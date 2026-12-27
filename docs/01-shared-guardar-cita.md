# 01 - [SHARED] DentaPlus - Guardar Cita

Sub-workflow compartido en **n8n** invocado mediante `Execute Workflow Trigger` para registrar o actualizar pacientes en la pestaña `Pacientes` y anexar citas confirmadas en la pestaña `Citas` de Google Sheets.

## Arquitectura y Flujo de Nodos

1. **`Execute Workflow Trigger` (`inputSource: passthrough`):** Recibe los datos de entrada desde otros workflows (como el agente recepcionista o reservas web), ya sea como campos directos o serializados en `query` como JSON string.
2. **`Registrar o Actualizar Cliente` (Google Sheets — `appendOrUpdate` en `Pacientes`):**
   - Hace coincidir por la columna `Telefono` (limpiando caracteres no numéricos).
   - Genera un `ID` con prefijo `PAC-` y timestamp (`yyyyMMddHHmmss`), registra `Nombre`, `Telefono`, `Email`, `Fecha_nacimiento` y `Fecha_registro` (`yyyy-MM-dd HH:mm:ss`).
   - `Email` y `Fecha_nacimiento` leen `query` (JSON parseado de forma segura con `try/catch`, aceptando string u objeto), además de la raíz del trigger, `body` y `$json`.
   - Define `Notas` según el origen (`Reserva realizada desde la web` si `canal === 'web'`; en caso contrario, `Reserva realizada desde whatsapp`).
3. **`Guardar en Citas` (Google Sheets — `append` en `Citas`):**
   - Registra `ID` (`yyyyMMddHHmmss`), `Event_ID_Google`, `Paciente_Nombre`, `Paciente_Telefono`, `Fecha_Cita`, `Hora_Cita`, `Tipo_Cita` (por defecto `Consulta General`), `Estado` (`Confirmada` por defecto), `Fecha_creacion` e inicializa `Recordatorio_24h`, `Recordatorio_12h` y `Recordatorio_1h` en `false`.
   - `Estado` usa `$('Execute Workflow Trigger').first()?.json?.status` (y `?.estado`, fallback `Confirmada`) para evitar fallos por índice en ejecuciones por lotes.
   - Normaliza el campo `Notas` eliminando frases de origen repetidas o prefijos duplicados del servicio/odontólogo, estructurando `Odontólogo: <valor>` (o `Sin preferencia`) y anexando `Detalle: <observaciones>` si aplica.
4. **`Confirmar exito` (Code):** Devuelve el contrato estable `{ "ok": true, "success": true, "folio": "<ID de Citas>", "status": "confirmed", "message": "Cita guardada exitosamente. Folio <ID>. Paciente registrado/actualizado en base de datos." }`, leyendo `ID` desde `$('Guardar en Citas').first()?.json`. `success` se conserva por compatibilidad con el agente recepcionista.

## Claves Esperadas en la Entrada

- **Identificación y contacto:** `patient_name` / `nombre`, `patient_phone` / `telefono`, `patient_email` / `email`, `fecha_nacimiento`.
- **Datos de la cita:** `service` (tipo de cita), `appointment_date` (`Fecha_Cita`, `YYYY-MM-DD`), `appointment_time` (`Hora_Cita`, `HH:mm`), `google_event_id` / `eventId` / `event_id` / `id`, `status` / `estado`.
- **Notas y contexto:** `notes` / `notas` (odontólogo o "Sin preferencia"), `observaciones` / `motivo` / `detalle`, `canal` (`whatsapp` o `web`) y `sheets_id`.

### Contrato de envío desde `landing/`

Cuando `VITE_BOOKING_MODE=webhook`, `landing/src/services/n8nWebhook.ts` envía `POST` JSON plano a `02 - [SHARED] DentaPlus - Webhook Reserva Landing` con:

```json
{
  "sheets_id": "<REDACTED>",
  "canal": "web",
  "patient_name": "Ana Torres",
  "patient_phone": "573001234567",
  "patient_email": "",
  "fecha_nacimiento": "",
  "service": "Valoración general",
  "appointment_date": "YYYY-MM-DD",
  "appointment_time": "HH:mm",
  "status": "Confirmada",
  "notes": "Sin preferencia",
  "google_event_id": "",
  "observaciones": ""
}
```

Además incluye `action: "create"`, `idempotency_key` y `source`, y los headers `Idempotency-Key` y `x-webhook-token` (opcional). `02` normaliza `body` a campos planos antes de invocar este sub-workflow (ver [docs/02-shared-webhook-reserva-landing.md](02-shared-webhook-reserva-landing.md)).

## Seguridad y Sanitización

- Los identificadores de hoja (`<REDACTED>`), credenciales de Service Account (`googleApi`), `errorWorkflow`, `versionId`, `instanceId`, `id` del workflow y `pinData` se mantienen sanitizados en el repositorio.