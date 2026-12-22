# DentaPlus Landing (local, sin Lovable)

Landing page adaptable en **React + TypeScript + Tailwind CSS + Vite** para comercializar y demostrar el paquete DentaPlus (reutilizable para cualquier clínica dental u otro negocio de agenda).

No depende de Lovable, su SDK ni su hosting: corre 100% en local y puede desplegarse en cualquier estático (Vercel, Netlify, Nginx, etc.).

## Arrancar en local

```bash
cd landing
npm install
npm run dev
```

Abre la URL que muestra Vite (por defecto `http://localhost:5173`).

Validaciones:

```bash
npx tsc --noEmit
npm run build
```

## Cambiar de clínica / nicho

Toda la configuración vive en `src/config/clinicConfig.ts`:

- `ClinicConfig`: define `brandName`, `nicheLabel`, `tagline`, `city`, `address`, `whatsappNumber`, `email`, `theme` (`primaryColor`, `secondaryColor`, `accentColor`, `logoUrl`, `heroImageUrl`), `webhook` (`n8nBookingUrl`, `requestTimeoutMs`, `sourceTag`), `services`, `schedule` (días hábiles, rango horario, festivos y aviso de cierre), `professionals` y `pricing` (`Esencial` $180.000 COP/mes + setup $400.000 COP; `Pro` $280.000 COP/mes + setup $700.000 COP; piloto 14 días).
- Presets incluidos: `defaultClinicConfig` (DentaPlus), `healthyTeethConfig` (Healthy Teeth) y `barberVipConfig` (Barber VIP, ejemplo de otro nicho).
- Para cambiar la razón social sin tocar componentes, edita el preset activo en `clinicConfig.ts` o selecciona otro con `VITE_CLINIC_PRESET=healthyteeth` / `barbervip`.

### Variables de entorno (`landing/.env`)

Copia `.env.example` a `.env` (nunca commitees `.env`):

| Variable | Descripción | Por defecto |
| --- | --- | --- |
| `VITE_N8N_WEBHOOK_URL` | URL del webhook de reservas de n8n | Vacío |
| `VITE_CLINIC_PRESET` | `dentaplus`, `healthyteeth` o `barbervip` | `dentaplus` |
| `VITE_DEMO_MODE` | `true` = simulador local, `false` = webhook real | `true` si no hay webhook configurado |

> El frontend **nunca** incluye API keys ni secretos. Si tu webhook n8n requiere autenticación, hazlo mediante un proxy/backend propio o un webhook con token en la ruta gestionado fuera del repo; no pongas `X-N8N-API-KEY` en `VITE_*`.

## Modo Demo Local vs. Webhook n8n Real

El interruptor visible en `DemoBanner` alterna entre ambos modos en caliente:

- **Modo Demo Local** (`src/services/demoBookingEngine.ts`): simula agenda en memoria/`localStorage`, bloquea domingos y festivos proponiendo los siguientes días hábiles, genera folios (`DP-...`), y permite crear, cancelar y reagendar de forma sincronizada. El drawer **«Simulador de WhatsApp (Dora)»** ejecuta los 3 escenarios del guion sin encender túneles ni exponer tu PC.
- **Webhook n8n Real** (`src/services/n8nWebhook.ts`): envía `POST` JSON con `AbortController` (timeout configurable), `Content-Type: application/json`, `Idempotency-Key` (`crypto.randomUUID()`), metadatos de origen (`source`, `clinic`, `meta`) y mensajes claros de error/reintento (timeout, red, HTTP).

## Conectar el webhook de n8n en producción

1. En n8n, activa el flujo compartido `02 - [SHARED] DentaPlus - Webhook Reserva Landing` y verifica que despache a `01 - [SHARED] DentaPlus - Guardar Cita`.
2. Copia la URL pública de producción del webhook (no `localhost`).
3. Configura `VITE_N8N_WEBHOOK_URL=https://tu-dominio/webhook/...` y `VITE_DEMO_MODE=false` en `landing/.env` (o en las variables de entorno de tu hosting).
4. Asegúrate de que el webhook acepte `POST` CORS desde el dominio de la landing y devuelva JSON con `{"ok": true, "message": "...", "folio": "..."}`.
5. El payload enviado incluye `action` (`create`, `reschedule`, `cancel`, `availability`), `patient`, `appointment` y `meta`; ajusta el mapeo en el workflow si tu esquema difiere.

## Aviso médico

El asistente gestiona citas e información general y **no reemplaza diagnóstico médico** ni valoración clínica presencial. Este aviso aparece en el formulario y en el footer.
