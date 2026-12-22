import { getActiveConfig, whatsappLink } from '../config/clinicConfig'

interface Props {
  onOpenSimulator: () => void
}

export function Hero({ onOpenSimulator }: Props) {
  const c = getActiveConfig()
  return (
    <section id="inicio" className="hero-surface pt-14 pb-20 sm:pt-20 sm:pb-24">
      <div className="container-shell grid items-center gap-12 lg:grid-cols-2">
        <div>
          <span className="section-kicker">
            <span className="brand-dot h-1.5 w-1.5 rounded-full" /> {c.nicheLabel} · {c.city}
          </span>
          <h1 className="mt-5 font-display text-4xl leading-[1.08] text-[var(--color-secondary)] sm:text-5xl lg:text-[3.5rem]">
            {c.tagline}
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-[var(--color-muted)]">
            Dora, tu asistente de WhatsApp y web, gestiona reservas, confirmaciones y recordatorios 24/7.
            Tu equipo se enfoca en atender; la agenda se organiza sola.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a href="#agendar" className="btn-primary">Reservar una cita</a>
            <button type="button" className="btn-secondary" onClick={onOpenSimulator}>
              Probar simulador de WhatsApp
            </button>
            <a
              href={whatsappLink(c.whatsappNumber, 'Hola, quiero agendar una cita.')}
              target="_blank"
              rel="noreferrer"
              className="text-sm font-semibold text-[var(--color-primary)] underline-offset-4 hover:underline"
            >
              WhatsApp directo →
            </a>
          </div>
          <div className="mt-9 grid max-w-lg grid-cols-3 gap-4 border-t border-slate-200/80 pt-6">
            <div><p className="font-display text-2xl text-[var(--color-secondary)]">24/7</p><p className="text-xs text-slate-500">Atención automática</p></div>
            <div><p className="font-display text-2xl text-[var(--color-secondary)]">3 recordatorios</p><p className="text-xs text-slate-500">24h · 12h · 1h</p></div>
            <div><p className="font-display text-2xl text-[var(--color-secondary)]">14 días</p><p className="text-xs text-slate-500">Piloto sin permanencia</p></div>
          </div>
        </div>
        <div className="relative">
          <div className="overflow-hidden rounded-3xl border border-white shadow-soft">
            <img
              src={c.theme.heroImageUrl}
              alt={`Instalaciones de ${c.brandName}`}
              className="h-[380px] w-full object-cover sm:h-[460px]"
              loading="eager"
            />
          </div>
          <div className="card absolute -bottom-5 -left-2 max-w-[260px] p-4 sm:left-6">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold text-white" style={{ background: 'var(--color-primary)' }}>D</span>
              <div>
                <p className="text-sm font-semibold text-slate-800">Dora · Asistente</p>
                <p className="text-[11px] text-emerald-600">En línea ahora</p>
              </div>
            </div>
            <p className="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-600">
              “Hola 👋 Soy Dora. ¿Deseas agendar o reagendar tu cita en {c.brandName}?”
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
