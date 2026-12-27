import type { ClinicConfig } from '../config/clinicConfig'
import type { BookingRequest, BookingResult } from './types'

const STORAGE_KEY = 'dentaplus_demo_appointments_v1'

interface StoredAppointment {
  folio: string
  patientName: string
  patientPhone: string
  service: string
  date: string
  time: string
  professional: string
  status: 'confirmed' | 'cancelled'
  createdAt: string
}

function loadAppointments(): StoredAppointment[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as StoredAppointment[]) : []
  } catch {
    return []
  }
}

function saveAppointments(items: StoredAppointment[]): void {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
}

function pad(n: number): string {
  return String(n).padStart(2, '0')
}

function toDateStr(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function parseDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number)
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0)
}

export function isClosedDate(dateStr: string, config: ClinicConfig): boolean {
  if (!dateStr) return false
  const d = parseDate(dateStr)
  const day = d.getDay()
  if (!config.schedule.businessDays.includes(day)) return true
  return config.schedule.closedDates.includes(dateStr)
}

export function nextBusinessDays(config: ClinicConfig, fromDateStr: string, count: number): string[] {
  const out: string[] = []
  const base = fromDateStr ? parseDate(fromDateStr) : new Date()
  const cursor = new Date(base.getFullYear(), base.getMonth(), base.getDate(), 12, 0, 0)
  // start from next day if current is closed or is the same day we want alternatives
  cursor.setDate(cursor.getDate() + 1)
  let guard = 0
  while (out.length < count && guard < 60) {
    const ds = toDateStr(cursor)
    if (!isClosedDate(ds, config)) out.push(ds)
    cursor.setDate(cursor.getDate() + 1)
    guard++
  }
  return out
}

export function generateSlots(config: ClinicConfig): string[] {
  const slots: string[] = []
  const [oh, om] = config.schedule.openTime.split(':').map(Number)
  const [ch, cm] = config.schedule.closeTime.split(':').map(Number)
  let minutes = oh * 60 + om
  const end = ch * 60 + cm
  while (minutes < end) {
    const h = Math.floor(minutes / 60)
    const m = minutes % 60
    slots.push(`${pad(h)}:${pad(m)}`)
    minutes += config.schedule.slotMinutes
  }
  return slots
}

export function getAvailableSlots(dateStr: string, config: ClinicConfig, excludeFolio?: string): string[] {
  if (!dateStr || isClosedDate(dateStr, config)) return []
  const all = generateSlots(config)
  const taken = new Set(
    loadAppointments()
      .filter((a) => a.status === 'confirmed' && a.date === dateStr && a.folio !== excludeFolio)
      .map((a) => a.time),
  )
  return all.filter((s) => !taken.has(s))
}

function makeFolio(): string {
  const now = new Date()
  const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase()
  return `DP-${stamp}-${rand}`
}

function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, '')
  if (digits.length === 10) return `57${digits}`
  return digits
}

function findByFolio(folio: string): StoredAppointment | undefined {
  return loadAppointments().find((a) => a.folio.toLowerCase() === folio.toLowerCase())
}

function findLatestByPhone(phone: string): StoredAppointment | undefined {
  const p = normalizePhone(phone)
  const items = loadAppointments()
    .filter((a) => normalizePhone(a.patientPhone) === p && a.status === 'confirmed')
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
  return items[0]
}

function delay(ms = 650): Promise<void> {
  return new Promise((r) => setTimeout(r, ms))
}

export async function processDemoBooking(req: BookingRequest, config: ClinicConfig): Promise<BookingResult> {
  await delay()
  const phone = normalizePhone(req.patientPhone)
  const items = loadAppointments()

  if (req.action === 'availability') {
    const slots = getAvailableSlots(req.preferredDate, config)
    if (isClosedDate(req.preferredDate, config)) {
      const suggestedDates = nextBusinessDays(config, req.preferredDate, 3)
      return {
        ok: true,
        action: 'availability',
        message: `La fecha ${req.preferredDate} no es hábil. ${config.schedule.closedNotice}`,
        suggestedDates,
      }
    }
    return {
      ok: true,
      action: 'availability',
      message: slots.length ? `Hay ${slots.length} horarios disponibles para ${req.preferredDate}.` : `No hay horarios disponibles para ${req.preferredDate}.`,
      suggestedDates: slots.length ? [] : nextBusinessDays(config, req.preferredDate, 3),
    }
  }

  if (req.action === 'create') {
    if (!req.patientName || !phone || !req.service || !req.preferredDate || !req.preferredTime) {
      return { ok: false, action: 'create', errorCode: 'MISSING_FIELDS', message: 'Faltan datos obligatorios para crear la cita.' }
    }
    if (phone.length < 12) {
      return { ok: false, action: 'create', errorCode: 'INVALID_PHONE', message: 'Indica un celular válido de 10 dígitos (lo normalizamos con 57).' }
    }
    if (isClosedDate(req.preferredDate, config)) {
      return {
        ok: false,
        action: 'create',
        errorCode: 'CLOSED_DATE',
        status: 'blocked',
        message: `No atendemos en la fecha seleccionada. ${config.schedule.closedNotice}`,
        suggestedDates: nextBusinessDays(config, req.preferredDate, 3),
      }
    }
    const available = getAvailableSlots(req.preferredDate, config)
    if (!available.includes(req.preferredTime)) {
      return {
        ok: false,
        action: 'create',
        errorCode: 'SLOT_TAKEN',
        status: 'conflict',
        message: `El horario ${req.preferredTime} ya no está disponible para ${req.preferredDate}. Elige otro horario.`,
        suggestedDates: nextBusinessDays(config, req.preferredDate, 2),
      }
    }
    const appt: StoredAppointment = {
      folio: makeFolio(),
      patientName: req.patientName.trim(),
      patientPhone: phone,
      service: req.service,
      date: req.preferredDate,
      time: req.preferredTime,
      professional: req.professional || 'Sin preferencia',
      status: 'confirmed',
      createdAt: new Date().toISOString(),
    }
    items.push(appt)
    saveAppointments(items)
    return {
      ok: true,
      action: 'create',
      folio: appt.folio,
      status: 'confirmed',
      message: `Cita confirmada. Folio ${appt.folio} para ${appt.date} a las ${appt.time}.`,
      appointment: appt,
    }
  }

  if (req.action === 'cancel') {
    const target = (req.rescheduleFromFolio ? findByFolio(req.rescheduleFromFolio) : undefined) || findLatestByPhone(phone)
    if (!target || target.status !== 'confirmed') {
      return { ok: false, action: 'cancel', errorCode: 'NOT_FOUND', message: 'No encontramos una cita activa con esos datos. Verifica el folio o el celular.' }
    }
    target.status = 'cancelled'
    saveAppointments(items)
    return { ok: true, action: 'cancel', folio: target.folio, status: 'cancelled', message: `Cita ${target.folio} cancelada correctamente.`, appointment: target }
  }

  if (req.action === 'reschedule') {
    const target = (req.rescheduleFromFolio ? findByFolio(req.rescheduleFromFolio) : undefined) || findLatestByPhone(phone)
    if (!target || target.status !== 'confirmed') {
      return { ok: false, action: 'reschedule', errorCode: 'NOT_FOUND', message: 'No encontramos una cita activa para reagendar. Indica el folio o el celular usado.' }
    }
    if (isClosedDate(req.preferredDate, config)) {
      return {
        ok: false,
        action: 'reschedule',
        errorCode: 'CLOSED_DATE',
        status: 'blocked',
        message: `No atendemos en la fecha seleccionada. ${config.schedule.closedNotice}`,
        suggestedDates: nextBusinessDays(config, req.preferredDate, 3),
      }
    }
    const available = getAvailableSlots(req.preferredDate, config, target.folio)
    if (!req.preferredDate || !req.preferredTime || !available.includes(req.preferredTime)) {
      return {
        ok: false,
        action: 'reschedule',
        errorCode: 'SLOT_TAKEN',
        status: 'conflict',
        message: `El horario ${req.preferredTime || '(sin hora)'} no está disponible. Elige otro horario.`,
        suggestedDates: nextBusinessDays(config, req.preferredDate || target.date, 2),
      }
    }
    target.date = req.preferredDate
    target.time = req.preferredTime
    if (req.service) target.service = req.service
    if (req.professional) target.professional = req.professional
    saveAppointments(items)
    return { ok: true, action: 'reschedule', folio: target.folio, status: 'confirmed', message: `Cita ${target.folio} reagendada para ${target.date} a las ${target.time}.`, appointment: target }
  }

  return { ok: false, action: req.action, errorCode: 'UNKNOWN_ACTION', message: 'Acción no soportada.' }
}

export function listDemoAppointments(): StoredAppointment[] {
  return loadAppointments().sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
}

export function resetDemoAppointments(): void {
  if (typeof window === 'undefined') return
  window.localStorage.removeItem(STORAGE_KEY)
}

export function seedDemoAppointments(config: ClinicConfig): void {
  const existing = loadAppointments()
  if (existing.length > 0) return
  const base = toDateStr(new Date())
  const next = nextBusinessDays(config, base, 2)
  const sample: StoredAppointment[] = [
    {
      folio: 'DP-DEMO-0001',
      patientName: 'María Pérez',
      patientPhone: '573001112233',
      service: config.services[0]?.name || 'Valoración',
      date: next[0] || base,
      time: config.schedule.openTime,
      professional: config.professionals[0]?.name || 'Sin preferencia',
      status: 'confirmed',
      createdAt: new Date().toISOString(),
    },
  ]
  saveAppointments(sample)
}
