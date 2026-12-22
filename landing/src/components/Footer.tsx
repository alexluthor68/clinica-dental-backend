import { getActiveConfig, whatsappLink } from '../config/clinicConfig'

export function Footer() {
  const c = getActiveConfig()
  return (
    <footer className="border-t border-slate-100 bg-[var(--color-secondary)] py-12 text-white/85">
      <div className="container-shell grid gap-8 md:grid-cols-3">
        <div>
          <p className="font-display text-2xl text-white">{c.brandName}</p>
          <p className="mt-2 text-sm text-white/70">{c.tagline}</p>
          <p className="mt-4 text-xs text-white/60">Paquete DentaPlus · Agenda automatizada con n8n + WhatsApp.</p>
        </div>
        <div className="text-sm">
          <p className="font-semibold text-white">Contacto</p>
          <p className="mt-2 text-white/70">{c.address} · {c.city}</p>
          <p className="mt-1 text-white/70">{c.email}</p>
          <a href={whatsappLink(c.whatsappNumber)} target="_blank" rel="noreferrer" className="mt-1 inline-block text-white underline-offset-4 hover:underline">
            WhatsApp {c.whatsappNumber}
          </a>
        </div>
        <div className="text-sm">
          <p className="font-semibold text-white">Aviso</p>
          <p className="mt-2 text-xs leading-relaxed text-white/70">
            El asistente gestiona citas e información y no reemplaza diagnóstico médico ni atención clínica presencial.
          </p>
          <p className="mt-3 text-xs text-white/50">© {new Date().getFullYear()} {c.brandName}. Todos los derechos reservados.</p>
        </div>
      </div>
    </footer>
  )
}
