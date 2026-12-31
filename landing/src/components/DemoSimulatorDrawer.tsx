import { useEffect, useState } from 'react'
import { getActiveConfig, isDemoMode } from '../config/clinicConfig'
import { generateSlots, getAvailableSlots, isClosedDate, listDemoAppointments, nextBusinessDays, resetDemoAppointments, seedDemoAppointments } from '../services/demoBookingEngine'
import { submitBooking } from '../services/n8nWebhook'
import type { BookingAction, BookingRequest, BookingResult } from '../services/types'

interface Props {
  open: boolean
  demoMode: boolean
  onClose: () => void
  onBooked: () => void
}

interface ChatMessage {
  from: 'dora' | 'user'
  text: string
}

interface Scenario {
  id: string
  label: string
  hint: string
  action: BookingAction
  buildRequest: (config: ReturnType<typeof getActiveConfig>) => BookingRequest
}

export function DemoSimulatorDrawer({ open, demoMode, onClose, onBooked }: Props) {
  const c = getActiveConfig()
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [busy, setBusy] = useState(false)
  const [lastResult, setLastResult] = useState<BookingResult | null>(null)

  useEffect(() => {
    if (open) {
      seedDemoAppointments(c)
      setMessages([
        {
          from: 'dora',
          text: `¡Hola! Soy Dora, el asistente de ${c.brandName} 👋 Puedo agendar, reagendar o cancelar citas. Elige un escenario para probar el guion de demo.`,
        },
      ])
      setLastResult(null)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  if (!open) return null

  const nextDay = nextBusinessDays(c, new Date().toISOString().slice(0, 10), 1)[0]
  const sunday = (() => {
    const d = new Date()
    const daysUntilSunday = (7 - d.getDay()) % 7 || 7
    d.setDate(d.getDate() + daysUntilSunday)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  })()
  const demoDate = isClosedDate(sunday, c) ? sunday : nextDay
  const freeSlots = demoMode ? getAvailableSlots(nextDay, c) : generateSlots(c)
  const chosenTime = freeSlots[1] || freeSlots[0] || c.schedule.openTime
  const appointments = listDemoAppointments()
  const existing = appointments.find((a) => a.status === 'confirmed')

  const scenarios: Scenario[] = [
    {
      id: 'agendar',
      label: '1. Agendar cita',
      hint: 'Reserva nueva con folio',
      action: 'create',
      buildRequest: (cfg) => ({
        action: 'create',
        clinicName: cfg.brandName,
        patientName: 'Camila Restrepo',
        patientPhone: '573008887766',
        service: cfg.services[1]?.name || cfg.services[0]?.name || 'Valoración',
        professional: 'Sin preferencia',
        preferredDate: nextDay,
        preferredTime: chosenTime,
        source: 'demo-simulator-whatsapp',
      }),
    },
    {
      id: 'reagendar',
      label: '2. Reagendar (domingo → día hábil)',
      hint: 'Bloqueo de domingos/festivos',
      action: 'reschedule',
      buildRequest: (cfg) => ({
        action: 'reschedule',
        clinicName: cfg.brandName,
        patientName: 'Camila Restrepo',
        patientPhone: '573008887766',
        service: cfg.services[0]?.name || '',
        professional: 'Sin preferencia',
        preferredDate: demoDate,
        preferredTime: chosenTime,
        rescheduleFromFolio: existing?.folio,
        source: 'demo-simulator-whatsapp',
      }),
    },
    {
      id: 'cancelar',
      label: '3. Cancelar cita',
      hint: 'Cancelación sincronizada',
      action: 'cancel',
      buildRequest: (cfg) => ({
        action: 'cancel',
        clinicName: cfg.brandName,
        patientName: 'Camila Restrepo',
        patientPhone: '573008887766',
        service: '',
        professional: '',
        preferredDate: '',
        preferredTime: '',
        rescheduleFromFolio: existing?.folio,
        source: 'demo-simulator-whatsapp',
      }),
    },
  ]

  async function runScenario(sc: Scenario) {
    const req = sc.buildRequest(c)
    const label = sc.label
    setBusy(true)
    setMessages((prev) => [...prev, { from: 'user', text: `${label} → ${req.patientName}` }])
    try {
      const res = await submitBooking(req, { demoMode, config: c })
      setLastResult(res)
      const reply =
        res.message +
        (res.suggestedDates?.length ? ` Fechas sugeridas: ${res.suggestedDates.join(', ')}.` : '')
      setMessages((prev) => [...prev, { from: 'dora', text: reply }])
      if (res.ok) {
        onBooked()
      }
    } catch {
      setMessages((prev) => [...prev, { from: 'dora', text: 'Ups, ocurrió un error inesperado. Intenta de nuevo.' }])
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-sm lg:inset-y-0 lg:left-auto lg:right-0 lg:w-[380px] lg:bg-transparent lg:backdrop-blur-none"
      role="dialog"
      aria-modal={false}
      aria-label="Simulador de WhatsApp"
    >
      <div className="flex h-full w-full max-w-md flex-col bg-[#ECE5DD] shadow-2xl lg:max-w-none lg:w-[380px] lg:border-l lg:border-slate-200">
        <div className="flex items-center justify-between bg-[#075E54] px-4 py-3 text-white">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/20 font-bold">D</span>
            <div>
              <p className="text-sm font-semibold">Dora · {c.brandName}</p>
              <p className="text-[11px] text-white/75">
                {demoMode ? 'Simulador local (sin n8n)' : 'Conectado a webhook n8n'}
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg px-2 py-1 text-xl leading-none hover:bg-white/15" aria-label="Cerrar">×</button>
        </div>

        <div className="flex items-center justify-between gap-2 bg-amber-50 px-4 py-2 text-[11px] text-amber-900">
          <span>{demoMode ? 'Modo Demo Local · agenda en tu navegador' : 'Modo Webhook Real · petición POST real'}</span>
          {demoMode && (
            <button
              type="button"
              onClick={() => { resetDemoAppointments(); seedDemoAppointments(c); setMessages([{ from: 'dora', text: 'Agenda demo reiniciada. ¿Probamos un escenario?' }]) }}
              className="font-semibold underline"
            >
              Reiniciar
            </button>
          )}
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto px-4 py-5">
          {messages.map((m, i) => (
            <div key={i} className={`flex ${m.from === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-sm ${m.from === 'user' ? 'rounded-br-none bg-[#DCF8C6] text-slate-900' : 'rounded-bl-none bg-white text-slate-800'}`}>
                {m.text}
              </div>
            </div>
          ))}
        </div>

        <div className="border-t border-slate-300/60 bg-white p-4">
          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">Escenarios del guion de demo</p>
          <div className="grid gap-2">
            {scenarios.map((sc) => (
              <button
                key={sc.id}
                type="button"
                disabled={busy}
                onClick={() => runScenario(sc)}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left text-sm font-semibold text-slate-800 transition hover:border-[var(--color-primary)] hover:bg-slate-50 disabled:opacity-50"
              >
                <span>{sc.label}</span>
                <span className="text-[10px] font-normal text-slate-500">{sc.hint}</span>
              </button>
            ))}
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
            {demoMode
              ? `Citas en memoria local: ${appointments.filter((a) => a.status === 'confirmed').length} confirmadas · ${appointments.length} registros.`
              : 'El botón envía el mismo payload que la landing al webhook configurado.'}
          </p>
          {!isDemoMode(c) && !demoMode && lastResult && (
            <p className="mt-1 text-[11px] text-slate-500">
              Última respuesta: {lastResult.errorCode || lastResult.status || 'OK'}
              {lastResult.folio ? ` · Folio: ${lastResult.folio}` : ''}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

