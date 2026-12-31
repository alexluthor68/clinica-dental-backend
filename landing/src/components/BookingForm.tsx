import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { getActiveConfig, whatsappLink } from '../config/clinicConfig'
import { generateSlots, getAvailableSlots, isClosedDate, nextBusinessDays } from '../services/demoBookingEngine'
import { submitBooking } from '../services/n8nWebhook'
import type { BookingAction, BookingRequest, BookingResult } from '../services/types'

interface Props {
  demoMode: boolean
  selectedPlan: string | null
  refreshKey: number
  onOpenSimulator: () => void
  onBooked: () => void
}

const ACTION_LABELS: Record<BookingAction, string> = {
  create: 'Nueva cita',
  reschedule: 'Reagendar',
  cancel: 'Cancelar cita',
  availability: 'Ver disponibilidad',
}

export function BookingForm({ demoMode, selectedPlan, refreshKey, onOpenSimulator, onBooked }: Props) {
  const c = getActiveConfig()
  const today = useMemo(() => new Date(), [])
  const defaultDate = useMemo(() => nextBusinessDays(c, today.toISOString().slice(0, 10), 1)[0] || today.toISOString().slice(0, 10), [c, today])
  const [action, setAction] = useState<BookingAction>('create')
  const [patientName, setPatientName] = useState('')
  const [patientPhone, setPatientPhone] = useState('')
  const [patientEmail, setPatientEmail] = useState('')
  const [fechaNacimiento, setFechaNacimiento] = useState('')
  const [service, setService] = useState(c.services[0]?.name || '')
  const [professional, setProfessional] = useState('Sin preferencia')
  const [date, setDate] = useState(defaultDate)
  const [time, setTime] = useState(c.schedule.openTime)
  const [notes, setNotes] = useState('')
  const [folio, setFolio] = useState('')
  const [result, setResult] = useState<BookingResult | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (selectedPlan) setNotes(`Interés en plan ${selectedPlan}`)
  }, [selectedPlan])

  const closed = isClosedDate(date, c)
  const slots = useMemo(
    () => (demoMode ? getAvailableSlots(date, c, action === 'reschedule' ? folio : undefined) : generateSlots(c)),
    [demoMode, date, c, action, folio, refreshKey],
  )
  const suggestions = useMemo(() => (closed ? nextBusinessDays(c, date, 3) : []), [closed, c, date])

  const requiresDateTime = action === 'create' || action === 'reschedule' || action === 'availability'
  const requiresIdentity = action === 'create' || action === 'reschedule' || action === 'cancel'

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setLoading(true)
    setResult(null)
    try {
      const req: BookingRequest = {
        action,
        clinicName: c.brandName,
        patientName: patientName.trim(),
        patientPhone: patientPhone.trim(),
        patientEmail: patientEmail.trim(),
        fechaNacimiento: fechaNacimiento.trim(),
        service,
        professional,
        preferredDate: requiresDateTime ? date : '',
        preferredTime: action === 'availability' ? '' : time,
        notes: notes.trim(),
        rescheduleFromFolio: folio.trim() || undefined,
        source: c.webhook.sourceTag,
      }
      const res = await submitBooking(req, { demoMode, config: c })
      setResult(res)
      if (res.ok) {
        onBooked()
        if (action === 'create' || action === 'reschedule') {
          setPatientName('')
          setPatientPhone('')
          setPatientEmail('')
          setFechaNacimiento('')
          setNotes('')
        }
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <section id="agendar" className="container-shell py-20">
      <div className="grid gap-10 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <span className="section-kicker">Reserva en línea</span>
          <h2 className="section-title mt-4">Agenda tu cita en minutos</h2>
          <p className="section-sub">
            Elige servicio, día y horario. En Modo Demo Local la reserva se guarda en este navegador y puedes cancelarla o reagendarla al instante.
          </p>
          <div className="card mt-8 space-y-4 text-sm">
            <div>
              <p className="font-semibold text-slate-800">Dónde estamos</p>
              <p className="mt-1 text-slate-600">{c.address} · {c.city}</p>
            </div>
            <div>
              <p className="font-semibold text-slate-800">Horario de atención</p>
              <p className="mt-1 text-slate-600">Lunes a sábado · {c.schedule.openTime} – {c.schedule.closeTime}</p>
              <p className="mt-1 text-xs text-amber-700">{c.schedule.closedNotice}</p>
            </div>
            <div>
              <p className="font-semibold text-slate-800">Contacto</p>
              <p className="mt-1 text-slate-600">{c.email}</p>
              <a
                href={whatsappLink(c.whatsappNumber, `Hola, necesito ayuda con mi cita en ${c.brandName}.`)}
                target="_blank"
                rel="noreferrer"
                className="mt-1 inline-block font-semibold text-[var(--color-primary)] hover:underline"
              >
                Escribir a WhatsApp →
              </a>
            </div>
          </div>
          <div className="mt-6 rounded-2xl border border-slate-200 bg-white/70 p-5 text-xs leading-relaxed text-slate-600">
            <p className="font-semibold text-slate-800">Aviso importante</p>
            <p className="mt-1.5">
              {c.nicheLabel === 'Barbería / agenda de turnos'
                ? 'Nuestro asistente gestiona turnos, horarios e información general del negocio; no sustituye asesoría profesional especializada.'
                : 'El asistente gestiona citas, horarios e información general y NO reemplaza el diagnóstico médico ni la valoración clínica presencial. Ante una urgencia, contacta directamente al consultorio.'}
            </p>
            <button type="button" onClick={onOpenSimulator} className="mt-3 font-semibold text-[var(--color-primary)] hover:underline">
              Probar los 3 escenarios con Dora →
            </button>
          </div>
        </div>

        <div className="card lg:col-span-3">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-5">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">Formulario de agenda</h3>
              <p className="text-xs text-slate-500">
                {demoMode ? 'Motor local · sin n8n' : 'POST a webhook n8n · canal: web · Idempotency-Key + timeout'}
              </p>
            </div>
            <span className={`rounded-full px-3 py-1 text-[11px] font-semibold ${demoMode ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>
              {demoMode ? 'Modo Demo Local' : 'Webhook n8n Real'}
            </span>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            {(Object.keys(ACTION_LABELS) as BookingAction[]).map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => { setAction(a); setResult(null) }}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${action === a ? 'text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                style={action === a ? { background: 'var(--color-primary)' } : undefined}
              >
                {ACTION_LABELS[a]}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="mt-6 grid gap-4 sm:grid-cols-2">
            {requiresIdentity && (
              <>
                <div>
                  <label className="label" htmlFor="patientName">Nombre completo</label>
                  <input id="patientName" className="input-field" value={patientName} onChange={(e) => setPatientName(e.target.value)} placeholder="Ej. Ana Torres" required />
                </div>
                <div>
                  <label className="label" htmlFor="patientPhone">Celular (WhatsApp)</label>
                  <input id="patientPhone" className="input-field" value={patientPhone} onChange={(e) => setPatientPhone(e.target.value)} placeholder="300 123 4567" inputMode="tel" required />
                </div>
              </>
            )}

            {action === 'create' && (
              <>
                <div>
                  <label className="label" htmlFor="patientEmail">Correo electrónico (opcional)</label>
                  <input id="patientEmail" type="email" className="input-field" value={patientEmail} onChange={(e) => setPatientEmail(e.target.value)} placeholder="nombre@correo.com" />
                </div>
                <div>
                  <label className="label" htmlFor="fechaNacimiento">Fecha de nacimiento (opcional)</label>
                  <input id="fechaNacimiento" type="date" className="input-field" value={fechaNacimiento} onChange={(e) => setFechaNacimiento(e.target.value)} />
                </div>
              </>
            )}

            {(action === 'cancel' || action === 'reschedule') && (
              <div className="sm:col-span-2">
                <label className="label" htmlFor="folio">Folio existente (opcional, si lo tienes)</label>
                <input id="folio" className="input-field" value={folio} onChange={(e) => setFolio(e.target.value)} placeholder="DP-20261222-..." />
              </div>
            )}

            {(action === 'create' || action === 'reschedule') && (
              <>
                <div>
                  <label className="label" htmlFor="service">Servicio</label>
                  <select id="service" className="input-field" value={service} onChange={(e) => setService(e.target.value)}>
                    {c.services.map((s) => <option key={s.name} value={s.name}>{s.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label" htmlFor="professional">Profesional</label>
                  <select id="professional" className="input-field" value={professional} onChange={(e) => setProfessional(e.target.value)}>
                    {c.professionals.map((p) => <option key={p.name} value={p.name}>{p.name}</option>)}
                  </select>
                </div>
              </>
            )}

            {requiresDateTime && (
              <div>
                <label className="label" htmlFor="date">Fecha preferida</label>
                <input id="date" type="date" className="input-field" value={date} onChange={(e) => setDate(e.target.value)} required />
                {closed && (
                  <p className="mt-2 text-xs font-medium text-amber-700">
                    Fecha no hábil. Sugerencias: {suggestions.join(', ') || 'próximo día hábil'}.
                  </p>
                )}
              </div>
            )}

            {(action === 'create' || action === 'reschedule') && (
              <div>
                <label className="label" htmlFor="time">Horario</label>
                <select id="time" className="input-field" value={time} onChange={(e) => setTime(e.target.value)}>
                  {slots.length === 0 && <option value="">Sin horarios disponibles</option>}
                  {slots.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                {action === 'create' && demoMode && slots.length < generateSlots(c).length && (
                  <p className="mt-1 text-[11px] text-slate-500">Algunos horarios ya están ocupados en la agenda demo.</p>
                )}
              </div>
            )}

            {(action === 'create' || action === 'reschedule') && (
              <div className="sm:col-span-2">
                <label className="label" htmlFor="notes">Notas (opcional)</label>
                <textarea id="notes" rows={2} className="input-field" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Cuéntanos brevemente tu motivo de consulta" />
              </div>
            )}

            <div className="sm:col-span-2">
              <button type="submit" className="btn-primary w-full" disabled={loading || (action !== 'cancel' && action !== 'availability' && slots.length === 0 && !closed)}>
                {loading ? 'Procesando…' : ACTION_LABELS[action]}
              </button>
            </div>
          </form>

          {result && (
            <div
              className={`mt-5 rounded-xl border p-4 text-sm ${result.ok ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : 'border-rose-200 bg-rose-50 text-rose-900'}`}
              role="status"
            >
              <p className="font-semibold">
                {result.ok
                  ? '�o" Listo'
                  : result.status === 'conflict'
                    ? 'Horario en conflicto'
                    : result.status === 'blocked'
                      ? (action === 'cancel' || action === 'reschedule' ? 'Acción no disponible en webhook' : 'Reserva bloqueada')
                      : 'No se pudo completar'}
              </p>
              <p className="mt-1">{result.message}</p>
              {(result.folio || result.status) && (
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold">
                  {result.folio && <span>Folio: {result.folio}</span>}
                  {result.status && <span>Status: {result.status}</span>}
                </div>
              )}
              {result.suggestedDates && result.suggestedDates.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold">Días hábiles sugeridos:</span>
                  {result.suggestedDates.map((d) => (
                    <button key={d} type="button" onClick={() => setDate(d)} className="rounded-lg border border-current/30 bg-white/70 px-2.5 py-1 text-xs font-semibold">
                      {d}
                    </button>
                  ))}
                </div>
              )}
              {result.ok && result.action !== 'availability' && !demoMode && (
                <p className="mt-2 text-xs opacity-80">Revisa tu WhatsApp para la confirmación de Dora.</p>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
