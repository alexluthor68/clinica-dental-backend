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

- `ClinicConfig`: define `brandName`, `nicheLabel`, `tagline`, `city`, `address`, `whatsappNumber`, `email`, `sheetsId` (libro `CONTROL CITAS DENTISTA` del tenant), `theme` (`primaryColor`, `secondaryColor`, `accentColor`, `logoUrl`, `heroImageUrl`), `webhook` (`n8nBookingUrl`, `requestTimeoutMs` 25000 ms por defecto, `sourceTag`, `token`), `services`, `schedule` (días hábiles, rango horario, festivos y aviso de cierre), `professionals` y `pricing` (`Esencial` $180.000 COP/mes + setup $400.000 COP; `Pro` $280.000 COP/mes + setup $700.000 COP; piloto 14 días).
- Presets incluidos: `defaultClinicConfig` (DentaPlus), `healthyTeethConfig` (Healthy Teeth) y `barberVipConfig` (Barber VIP, ejemplo de otro nicho).
- Para cambiar la razón social sin tocar componentes, edita el preset activo en `clinicConfig.ts` o selecciona otro con `VITE_CLINIC_PRESET=healthyteeth` / `barbervip`.

### Variables de entorno (`landing/.env`)

Copia `.env.example` a `.env` (nunca commitees `.env`):

| Variable | Descripción | Por defecto |
| --- | --- | --- |
| `VITE_BOOKING_MODE` | `demo` = simulador local, `webhook` = envío real (solo si hay URL) | `demo` |
| `VITE_BOOKING_WEBHOOK_URL` | URL del webhook `02 - [SHARED] DentaPlus - Webhook Reserva Landing` | Vacío |
| `VITE_BOOKING_WEBHOOK_TOKEN` | Token opcional enviado en header `x-webhook-token` (solo bajo privilegio; en SPA esttica queda expuesto en el bundle, no es secreto real) | Vaco |
| `VITE_BOOKING_SHEETS_ID` | `sheets_id` del libro `CONTROL CITAS DENTISTA` de la clínica | Vacío |
| `VITE_BOOKING_TIMEOUT_MS` | Timeout de la peticin `POST` en ms | `25000` |
| `VITE_N8N_WEBHOOK_URL` | Alias de compatibilidad para la URL del webhook | Vacío |
| `VITE_CLINIC_PRESET` | `dentaplus`, `healthyteeth` o `barbervip` | `dentaplus` |
| `VITE_DEMO_MODE` | Legado; `VITE_BOOKING_MODE` tiene prioridad | `true` |

> El frontend **nunca** incluye API keys ni secretos de n8n. `VITE_BOOKING_WEBHOOK_TOKEN` es un token de bajo privilegio para el webhook público de la landing y queda visible en el bundle: no uses `X-N8N-API-KEY`; para secretos reales, usa un proxy/backend propio. Si `VITE_BOOKING_MODE=webhook` pero falta `VITE_BOOKING_WEBHOOK_URL`, la landing hace fallback limpio al Modo Demo Local.

## Modo Demo Local vs. Webhook n8n Real

El interruptor visible en `DemoBanner` alterna entre ambos modos en caliente:

- **Modo Demo Local** (`src/services/demoBookingEngine.ts`): simula agenda en memoria/`localStorage`, bloquea domingos y festivos proponiendo los siguientes días hábiles, genera folios (`DP-...`), y permite crear, cancelar y reagendar de forma sincronizada. El drawer **«Simulador de WhatsApp (Dora)»** ejecuta los 3 escenarios del guion sin encender túneles ni exponer tu PC.
- **Webhook n8n Real** (`src/services/n8nWebhook.ts`): envía `POST` JSON plano con `AbortController` (timeout configurable), `Content-Type: application/json`, `Idempotency-Key` (`crypto.randomUUID()`), `x-webhook-token` opcional, `canal: "web"` y `sheets_id` del tenant, y normaliza respuestas `confirmed` / `conflict` / `blocked` (objeto directo, array de 1 elemento `[{ ... }]` o texto/JSON plano) mostrando en la UI el `message`, `folio` (`folio` o `cita_id`) y `status` reales cuando HTTP es exitoso y `ok !== false`; el mensaje genérico queda reservado para errores de red/`catch`.

## Conectar el webhook de n8n en produccin

1. En n8n, activa el flujo compartido `02 - [SHARED] DentaPlus - Webhook Reserva Landing` y verifica que normalice `body` y despache a `01 - [SHARED] DentaPlus - Guardar Cita`.
2. Copia la URL pblica de produccin del webhook (no `localhost`).
3. Configura en `landing/.env` (o en el hosting): `VITE_BOOKING_MODE=webhook`, `VITE_BOOKING_WEBHOOK_URL=https://tu-dominio/webhook/...`, `VITE_BOOKING_SHEETS_ID=<ID del libro>` y, si aplica, `VITE_BOOKING_WEBHOOK_TOKEN=<token de bajo privilegio>`.
4. En n8n, restringe `allowedOrigins` al dominio HTTPS real de la landing (ej. `https://landing.tu-clinica.example`), no `*`. Valida el header `x-webhook-token` (ejemplo: `landing-public-token-ejemplo`) y la idempotencia en el borde/n8n. Nota: en SPA esttica el token `VITE_*` es visible en el cliente; para produccin conviene un proxy/backend propio que inyecte/valide el token.
5. Asegrate de que el webhook acepte `POST` CORS solo desde el dominio de la landing y devuelva un contrato estable: `{"ok": true, "folio": "...", "status": "confirmed", "message": "..."}` o `{"ok": false, "status": "conflict" | "blocked", "message": "...", "suggestedDates": []}`.
6. Payload `POST` (campos planos esperados por `01 - Guardar Cita`): `sheets_id`, `canal: "web"`, `patient_name`, `patient_phone`, `patient_email`, `fecha_nacimiento`, `service`, `appointment_date` (`YYYY-MM-DD`), `appointment_time` (`HH:mm`), `status: "Confirmada"`, `notes`, `google_event_id`, ms `observaciones`, `action`, `idempotency_key` y `source`.
7. La cancelacin y el reagendamiento por webhook estn bloqueados con mensaje explcito; se gestionan en Modo Demo Local o por WhatsApp hasta habilitar un flujo dedicado.

## Aviso médico

El asistente gestiona citas e información general y **no reemplaza diagnóstico médico** ni valoración clínica presencial. Este aviso aparece en el formulario y en el footer.
