import { getActiveConfig, whatsappLink } from '../config/clinicConfig'

interface Props { demoMode: boolean }

export function Navbar({ demoMode }: Props) {
  const c = getActiveConfig()
  return (
    <header className="sticky top-0 z-40 border-b border-slate-100/80 bg-white/90 backdrop-blur">
      <div className="container-shell flex h-16 items-center justify-between gap-4">
        <a href="#inicio" className="flex items-center gap-2 font-display text-xl text-[var(--color-secondary)]">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-white" style={{ background: 'var(--color-primary)' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 3c-2.5 0-5 1.8-5.5 4.5C5.7 9 5 10.8 5 12.5c0 2.2 1 4.3 2 6 .6 1 1.7 1.5 2.8 1.2 1-.3 1.6-1.3 1.7-2.4l.2-2c.1-.8.7-1.3 1.3-1.3s1.2.5 1.3 1.3l.2 2c.1 1.1.7 2.1 1.7 2.4 1.1.3 2.2-.2 2.8-1.2 1-1.7 2-3.8 2-6 0-1.7-.7-3.5-1.5-5C17 4.8 14.5 3 12 3Z" stroke="currentColor" strokeWidth="1.5"/></svg>
          </span>
          <span>{c.brandName}</span>
        </a>
        <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex">
          <a href="#servicios" className="hover:text-[var(--color-primary)]">Servicios</a>
          <a href="#precios" className="hover:text-[var(--color-primary)]">Planes</a>
          <a href="#agendar" className="hover:text-[var(--color-primary)]">Agendar</a>
        </nav>
        <div className="flex items-center gap-3">
          <span className={`hidden rounded-full px-2.5 py-1 text-[11px] font-semibold sm:inline-flex ${demoMode ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>
            {demoMode ? 'Modo demo' : 'Webhook real'}
          </span>
          <a className="btn-primary !px-4 !py-2.5" href={whatsappLink(c.whatsappNumber, `Hola, quiero información sobre ${c.brandName}.`)} target="_blank" rel="noreferrer">
            Hablar por WhatsApp
          </a>
        </div>
      </div>
    </header>
  )
}
