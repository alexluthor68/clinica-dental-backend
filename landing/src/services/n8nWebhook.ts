import type { ClinicConfig } from '../config/clinicConfig'
import type { BookingRequest, BookingResult } from './types'
import { processDemoBooking } from './demoBookingEngine'

export interface SubmitOptions {
  demoMode: boolean
  config: ClinicConfig
  signal?: AbortSignal
}

function buildPayload(req: BookingRequest, config: ClinicConfig) {
  return {
    source: req.source || config.webhook.sourceTag,
    clinic: {
      brandName: config.brandName,
      presetKey: config.presetKey,
      timezone: config.schedule.timezone,
    },
    action: req.action,
    patient: {
      name: req.patientName,
      phone: req.patientPhone,
    },
    appointment: {
      service: req.service,
      date: req.preferredDate,
      time: req.preferredTime,
      professional: req.professional,
      notes: req.notes || '',
      rescheduleFromFolio: req.rescheduleFromFolio || '',
    },
    meta: {
      sentAt: new Date().toISOString(),
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'unknown',
      demo: false,
    },
  }
}

export async function submitBooking(req: BookingRequest, opts: SubmitOptions): Promise<BookingResult> {
  if (opts.demoMode) {
    return processDemoBooking(req, opts.config)
  }

  const url = opts.config.webhook.n8nBookingUrl
  if (!url) {
    return {
      ok: false,
      action: req.action,
      errorCode: 'NO_WEBHOOK',
      message: 'No hay webhook de n8n configurado. Activa el Modo Demo o define VITE_N8N_WEBHOOK_URL.',
    }
  }

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), opts.config.webhook.requestTimeoutMs || 12000)
  const onAbort = () => controller.abort()
  if (opts.signal) {
    if (opts.signal.aborted) controller.abort()
    else opts.signal.addEventListener('abort', onAbort, { once: true })
  }

  try {
    const idempotencyKey = typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `idemp-${Date.now()}-${Math.random().toString(16).slice(2)}`

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Idempotency-Key': idempotencyKey,
      },
      body: JSON.stringify(buildPayload(req, opts.config)),
      signal: controller.signal,
    })

    const contentType = res.headers.get('content-type') || ''
    const isJson = contentType.includes('application/json')
    const data = isJson ? await res.json().catch(() => null) : await res.text().catch(() => null)

    if (!res.ok) {
      const detail =
        (data && typeof data === 'object' && ('message' in data || 'error' in data)
          ? String((data as { message?: string; error?: string }).message || (data as { error?: string }).error)
          : typeof data === 'string'
            ? data.slice(0, 180)
            : '') || `HTTP ${res.status}`
      return {
        ok: false,
        action: req.action,
        errorCode: `HTTP_${res.status}`,
        message: `El webhook respondió con error (${res.status}). ${detail}. Puedes reintentar.`,
      }
    }

    if (data && typeof data === 'object') {
      const obj = data as Record<string, unknown>
      const ok = obj.ok === true || obj.success === true || obj.status === 'ok' || obj.status === 'confirmed'
      const message =
        (typeof obj.message === 'string' && obj.message) ||
        (typeof obj.reply === 'string' && obj.reply) ||
        (ok ? 'Solicitud recibida correctamente por n8n.' : 'El webhook respondió, pero sin confirmación clara.')
      return {
        ok,
        action: req.action,
        folio: typeof obj.folio === 'string' ? obj.folio : typeof obj.id === 'string' ? obj.id : undefined,
        message,
        suggestedDates: Array.isArray(obj.suggestedDates) ? (obj.suggestedDates.filter((x) => typeof x === 'string') as string[]) : undefined,
        appointment: obj.appointment && typeof obj.appointment === 'object' ? (obj.appointment as BookingResult['appointment']) : undefined,
      }
    }

    return {
      ok: true,
      action: req.action,
      message: typeof data === 'string' && data.trim() ? data.trim() : 'Solicitud enviada al webhook de n8n.',
    }
  } catch (err) {
    const isAbort = err instanceof DOMException && err.name === 'AbortError'
    return {
      ok: false,
      action: req.action,
      errorCode: isAbort ? 'TIMEOUT' : 'NETWORK_ERROR',
      message: isAbort
        ? `La solicitud tardó más de ${(opts.config.webhook.requestTimeoutMs || 12000) / 1000}s. Verifica tu conexión o el webhook e intenta de nuevo.`
        : 'No se pudo conectar con el webhook. Revisa la URL, CORS/HTTPS o tu conexión e intenta de nuevo.',
    }
  } finally {
    clearTimeout(timeout)
    if (opts.signal) opts.signal.removeEventListener('abort', onAbort)
  }
}
