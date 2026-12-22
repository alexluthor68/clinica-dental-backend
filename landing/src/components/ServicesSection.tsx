import { getActiveConfig } from '../config/clinicConfig'

export function ServicesSection() {
  const c = getActiveConfig()
  return (
    <section id="servicios" className="container-shell py-20">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <span className="section-kicker">Lo que puedes ofrecer</span>
          <h2 className="section-title mt-4">Servicios configurables para {c.brandName}</h2>
          <p className="section-sub">
            Cambia la razón social, la paleta y el catálogo desde <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">src/config/clinicConfig.ts</code> sin tocar los componentes.
          </p>
        </div>
        <p className="text-xs font-medium text-slate-500">Horario: {c.schedule.openTime} – {c.schedule.closeTime} · {c.schedule.closedNotice}</p>
      </div>
      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {c.services.map((s) => (
          <article key={s.name} className="card group transition hover:-translate-y-0.5 hover:shadow-lg">
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-base font-semibold text-slate-900">{s.name}</h3>
              <span className="shrink-0 rounded-full bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-500">{s.durationMin} min</span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{s.description}</p>
            {s.priceFrom && (
              <p className="mt-4 text-sm font-semibold" style={{ color: 'var(--color-primary)' }}>Desde {s.priceFrom}</p>
            )}
          </article>
        ))}
      </div>
      <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-6">
        <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500">Profesionales disponibles</h3>
        <div className="mt-4 flex flex-wrap gap-3">
          {c.professionals.map((p) => (
            <div key={p.name} className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold text-white" style={{ background: 'var(--color-secondary)' }}>
                {p.name.split(' ').map((w) => w[0]).slice(0, 2).join('')}
              </span>
              <div>
                <p className="text-sm font-semibold text-slate-800">{p.name}</p>
                <p className="text-xs text-slate-500">{p.role}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
