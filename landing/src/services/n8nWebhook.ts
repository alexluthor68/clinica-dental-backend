import type { ClinicConfig } from '../config/clinicConfig'
import type { BookingAction, BookingRequest, BookingResult, BookingStatus } from './types'
import { processDemoBooking } from './demoBookingEngine'

export interface SubmitOptions {
  demoMode: boolean
  config: ClinicConfig
  signal?: AbortSignal
}

function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, '')
  if (digits.length === 10 && !digits.startsWith('57')) return `57${digits}`
  return digits
}

function buildPayload(req: BookingRequest, config: ClinicConfig, idempotencyKey: string) {
  return {
    sheets_id: config.sheetsId,
    canal: 'web',
    patient_name: req.patientName.trim(),
    patient_phone: normalizePhone(req.patientPhone),
    patient_email: (req.patientEmail || '').trim(),
    fecha_nacimiento: (req.fechaNacimiento || '').trim(),
    service: req.service,
    appointment_date: req.preferredDate,
    appointment_time: req.preferredTime,
    status: 'Confirmada',
    notes: req.professional || 'Sin preferencia',
    google_event_id: (req.googleEventId || '').trim(),
    observaciones: (req.notes || '').trim(),
    action: req.action,
    idempotency_key: idempotencyKey,
    source: req.source || config.webhook.sourceTag,
  }
}

function toFolio(value: unknown): string | undefined {
  if (typeof value === 'string' && value.trim()) return value.trim()
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  return undefined
}

function unwrapPayload(raw: unknown): { obj?: Record<string, unknown>; text?: string } {
  let current: unknown = raw
  for (let i = 0; i < 4; i++) {
    if (Array.isArray(current)) {
      current = current[0]
      continue
    }
    if (typeof current === 'string') {
      const trimmed = current.trim()
      if (!trimmed) return {}
      try {
        const parsed: unknown = JSON.parse(trimmed)
        if (parsed !== current) {
          current = parsed
          continue
        }
      } catch {
        return { text: trimmed }
      }
      return { text: trimmed }
    }
    if (current && typeof current === 'object') {
      return { obj: current as Record<string, unknown> }
    }
    return {}
  }
  return {}
}

function normalizeResponse(raw: unknown, action: BookingAction, httpOk = true): BookingResult {
  const { obj, text } = unwrapPayload(raw)

  if (!obj) {
    if (text) {
      return {
        ok: httpOk,
        action,
        status: httpOk ? 'confirmed' : 'error',
        errorCode: httpOk ? undefined : 'HTTP_ERROR',
        message: text,
      }
    }
    return httpOk
      ? { ok: true, action, status: 'confirmed', message: 'Solicitud procesada correctamente por n8n (respuesta vacía).' }
      : { ok: false, action, status: 'error', errorCode: 'EMPTY_RESPONSE', message: 'El webhook respondió sin cuerpo de confirmación.' }
  }

  const folio = toFolio(obj.folio) || toFolio(obj.cita_id) || toFolio(obj.id)
  const rawStatus = String(obj.status ?? '').toLowerCase().trim()
  const explicitFailureStatus =
    rawStatus === 'conflict' ||
    rawStatus === 'slot_taken' ||
    rawStatus === 'occupied' ||
    rawStatus === 'blocked' ||
    rawStatus === 'closed_date' ||
    rawStatus === 'invalid' ||
    rawStatus === 'rejected' ||
    rawStatus === 'error'
  const confirmed = httpOk && obj.ok !== false && obj.success !== false && obj.conflict !== true && obj.blocked !== true && !explicitFailureStatus
  const conflict =
    !confirmed && (obj.conflict === true || rawStatus === 'conflict' || rawStatus === 'slot_taken' || rawStatus === 'occupied')
  const blocked =
    !confirmed &&
    (obj.blocked === true || rawStatus === 'blocked' || rawStatus === 'closed_date' || rawStatus === 'invalid' || rawStatus === 'rejected')
  const status: BookingStatus = confirmed ? 'confirmed' : conflict ? 'conflict' : blocked ? 'blocked' : 'error'

  const detail = (typeof obj.message === 'string' && obj.message.trim()) || (typeof obj.reply === 'string' && obj.reply.trim()) || ''
  let message: string
  if (status === 'confirmed') {
    message = detail || (folio ? `Cita confirmada. Folio ${folio}.` : 'Solicitud recibida correctamente por n8n.')
    if (folio && !message.includes(folio)) message = `${message} Folio: ${folio}.`
  } else if (status === 'conflict') {
    message = detail || `El horario o la cita ya se encuentra registrado${folio ? ` (folio ${folio})` : ''}. Elige otro horario o verifica tu reserva e inténtalo de nuevo.`
  } else if (status === 'blocked') {
    message = detail || 'La reserva fue bloqueada por validación (fecha no hábil, domingo/festivo o datos incompletos). Revisa los datos e inténtalo de nuevo.'
  } else {
    message = detail || 'El webhook respondió sin una confirmación clara. Revisa la configuración del flujo e inténtalo de nuevo.'
  }

  return {
    ok: status === 'confirmed',
    action,
    folio,
    status,
    message,
    suggestedDates: Array.isArray(obj.suggestedDates)
      ? (obj.suggestedDates.filter((x): x is string => typeof x === 'string') as string[])
      : undefined,
    appointment: obj.appointment && typeof obj.appointment === 'object' ? (obj.appointment as BookingResult['appointment']) : undefined,
    errorCode: status === 'confirmed' ? undefined : status.toUpperCase(),
  }
}

export async function submitBooking(req: BookingRequest, opts: SubmitOptions): Promise<BookingResult> {
  const url = opts.config.webhook.n8nBookingUrl.trim()

  if (opts.demoMode || !url) {
    const res = await processDemoBooking(req, opts.config)
    if (opts.demoMode) return res
    return { ...res, message: `Webhook no configurado: se aplicó el fallback al Modo Demo Local. ${res.message}` }
  }

  if (req.action !== 'create') {
    return {
      ok: false,
      action: req.action,
      status: 'blocked',
      errorCode: 'ACTION_BLOCKED',
      message: 'El webhook n8n solo admite reservas nuevas. Para cancelar o reagendar usa el Modo Demo Local o contáctanos por WhatsApp.',
    }
  }

  const controller = new AbortController()
  const timeoutMs = opts.config.webhook.requestTimeoutMs || 25000
  const timeout = setTimeout(() => controller.abort(), timeoutMs)
  const onAbort = () => controller.abort()
  if (opts.signal) {
    if (opts.signal.aborted) controller.abort()
    else opts.signal.addEventListener('abort', onAbort, { once: true })
  }

  try {
    const idempotencyKey = typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `idemp-${Date.now()}-${Math.random().toString(16).slice(2)}`

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'Idempotency-Key': idempotencyKey,
    }
    // Token publico de bajo privilegio para el webhook de la landing (VITE_BOOKING_WEBHOOK_TOKEN).
    // Nota: al ser una SPA estatica, este valor es visible en el cliente; no usar secretos reales.
    // Para produccion se recomienda proxy/backend propio o validacion reforzada en n8n.
    const token = opts.config.webhook.token.trim()
    if (token) headers['x-webhook-token'] = token

    const res = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(buildPayload(req, opts.config, idempotencyKey)),
      signal: controller.signal,
    })

    const data: unknown = await res.text().catch(() => '')

    if (!res.ok) {
      const { obj, text } = unwrapPayload(data)
      const detail =
        (obj
          ? (typeof obj.message === 'string' && obj.message.trim()) || (typeof obj.error === 'string' && obj.error.trim()) || ''
          : text
            ? text.slice(0, 180)
            : '') || `HTTP ${res.status}`
      const status: BookingStatus = res.status === 409 ? 'conflict' : res.status === 403 || res.status === 400 ? 'blocked' : 'error'
      return {
        ok: false,
        action: req.action,
        status,
        errorCode: `HTTP_${res.status}`,
        message: `El webhook respondió con error (${res.status}). ${detail}. ${status === 'conflict' ? 'Elige otro horario e inténtalo de nuevo.' : 'Puedes reintentar.'}`,
      }
    }

    return normalizeResponse(data, req.action, res.ok)
  } catch (err) {
    const isAbort = err instanceof DOMException && err.name === 'AbortError'
    return {
      ok: false,
      action: req.action,
      status: 'error',
      errorCode: isAbort ? 'TIMEOUT' : 'NETWORK_ERROR',
      message: isAbort
        ? `La solicitud tardó más de ${timeoutMs / 1000}s. Verifica tu conexión o el webhook e intenta de nuevo.`
        : 'Solicitud enviada al webhook de n8n (fallback por error de red): no se recibió confirmación. Revisa la URL, CORS/HTTPS o tu conexión e inténtalo de nuevo.',
    }
  } finally {
    clearTimeout(timeout)
    if (opts.signal) opts.signal.removeEventListener('abort', onAbort)
  }
}
