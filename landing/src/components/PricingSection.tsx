import { formatCop, getActiveConfig } from '../config/clinicConfig'

interface Props { onSelectPlan: (planName: string) => void }

export function PricingSection({ onSelectPlan }: Props) {
  const c = getActiveConfig()
  const { pricing } = c
  return (
    <section id="precios" className="border-t border-slate-100 bg-white py-20">
      <div className="container-shell">
        <div className="text-center">
          <span className="section-kicker">Paquete DentaPlus</span>
          <h2 className="section-title mt-4">Un plan claro, sin costos ocultos</h2>
          <p className="section-sub mx-auto">
            Piloto de {pricing.pilotDays} días incluido para validar el flujo con tu equipo antes de formalizar.
          </p>
        </div>
        <div className="mx-auto mt-12 grid max-w-4xl gap-6 md:grid-cols-2">
          {pricing.plans.map((plan) => (
            <article
              key={plan.name}
              className={`relative rounded-2xl border p-7 ${plan.highlighted ? 'border-transparent text-white shadow-xl' : 'border-slate-200 bg-white'}`}
              style={plan.highlighted ? { background: 'var(--color-secondary)' } : undefined}
            >
              {plan.highlighted && (
                <span className="absolute -top-3 right-6 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-white" style={{ background: 'var(--color-accent)', color: '#1C1917' }}>
                  Más recomendado
                </span>
              )}
              <h3 className={`font-display text-2xl ${plan.highlighted ? 'text-white' : 'text-[var(--color-secondary)]'}`}>{plan.name}</h3>
              <p className={`mt-4 text-3xl font-bold ${plan.highlighted ? 'text-white' : 'text-slate-900'}`}>
                {formatCop(plan.monthlyCop)} <span className={`text-sm font-medium ${plan.highlighted ? 'text-white/70' : 'text-slate-500'}`}>/ mes</span>
              </p>
              <p className={`mt-1 text-xs ${plan.highlighted ? 'text-white/70' : 'text-slate-500'}`}>
                Implementación (pago único): {formatCop(plan.setupCop)}
              </p>
              <p className={`mt-1 text-[11px] ${plan.highlighted ? 'text-white/60' : 'text-slate-400'}`}>
                Piloto {pricing.pilotDays} días incluido
              </p>
              <ul className="mt-6 space-y-3 text-sm">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2.5">
                    <span className="mt-0.5 font-bold" style={{ color: plan.highlighted ? 'var(--color-accent)' : 'var(--color-primary)' }}>✓</span>
                    <span className={plan.highlighted ? 'text-white/90' : 'text-slate-700'}>{f}</span>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => onSelectPlan(plan.name)}
                className={`mt-8 w-full rounded-xl px-5 py-3 text-sm font-semibold transition ${plan.highlighted ? 'text-slate-900 hover:brightness-95' : 'btn-secondary'}`}
                style={plan.highlighted ? { background: 'var(--color-accent)' } : undefined}
              >
                {plan.ctaLabel}
              </button>
            </article>
          ))}
        </div>
        <div className="mx-auto mt-8 max-w-4xl text-center text-xs text-slate-500">
          {pricing.notes.map((n) => <p key={n}>{n}</p>)}
        </div>
      </div>
    </section>
  )
}
