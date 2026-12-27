interface Props {
  demoMode: boolean
  webhookConfigured: boolean
  onToggleDemo: (value: boolean) => void
  onOpenSimulator: () => void
}

export function DemoBanner({ demoMode, webhookConfigured, onToggleDemo, onOpenSimulator }: Props) {
  return (
    <section className="border-y border-amber-200/70 bg-amber-50/80">
      <div className="container-shell flex flex-col gap-4 py-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-200/80 text-amber-900">⚡</span>
          <div>
            <p className="text-sm font-bold text-amber-950">
              {demoMode ? 'Modo Demo Local activo' : 'Webhook n8n Real activo'}
            </p>
            <p className="text-xs text-amber-900/80">
              {demoMode
                ? 'Todo funciona sin n8n ni internet: la agenda se simula en tu navegador (localStorage). Cambia al webhook real cuando conectes n8n.'
                : 'Las reservas se envían por POST JSON a tu webhook de n8n (canal: "web") con timeout e Idempotency-Key.'}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={onOpenSimulator} className="btn-secondary !px-3 !py-2 !text-xs">
            Abrir simulador de WhatsApp
          </button>
          <div className="inline-flex rounded-xl border border-amber-300 bg-white p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => onToggleDemo(true)}
              className={`rounded-lg px-3 py-1.5 transition ${demoMode ? 'text-white' : 'text-amber-900 hover:bg-amber-50'}`}
              style={demoMode ? { background: 'var(--color-primary)' } : undefined}
              aria-pressed={demoMode}
            >
              Modo Demo Local
            </button>
            <button
              type="button"
              onClick={() => onToggleDemo(false)}
              disabled={!webhookConfigured}
              title={webhookConfigured ? undefined : 'Configura VITE_BOOKING_WEBHOOK_URL y VITE_BOOKING_MODE=webhook para habilitar el envío real'}
              className={`rounded-lg px-3 py-1.5 transition ${!demoMode ? 'text-white' : 'text-amber-900 hover:bg-amber-50'} disabled:cursor-not-allowed disabled:opacity-45`}
              style={!demoMode ? { background: 'var(--color-primary)' } : undefined}
              aria-pressed={!demoMode}
            >
              Webhook n8n Real
            </button>
          </div>
          {!webhookConfigured && (
            <p className="w-full text-[11px] text-amber-900/75">
              Webhook no configurado: las reservas siempre usan el simulador local.
            </p>
          )}
        </div>
      </div>
    </section>
  )
}
