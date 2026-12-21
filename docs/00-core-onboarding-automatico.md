# 00 - [CORE] DentaPlus - ONBOARDING AUTOMATICO

Workflow de **n8n** que automatiza el alta/onboarding de una nueva clínica DentaPlus a partir de respuestas de formulario en Google Sheets: registra la clínica, crea su Sheet de citas, clona/parametriza los workflows plantilla, configura Evolution API (WhatsApp) y notifica al equipo.

## Propósito

- Centralizar el aprovisionamiento inicial de una clínica (config + recursos + workflows) en un solo flujo.
- Clonar plantillas DentaPlus (`10/11/20/21/22/99`) por clínica y activar los flujos operativos.
- Dejar trazabilidad en la DB de agentes y notificar pendientes manuales (QR WhatsApp, compartir Sheet con service account, prueba final).

## Trigger y flujo principal

1. **`Nueva Respuesta Formulario`** (`Google Sheets Trigger`, `rowAdded`): detecta una nueva fila en la hoja de respuestas del formulario.
2. **`Mapear Formulario`** (`Code`): normaliza campos del formulario (nombre clínica, email, teléfono emergencia, `Calendar_ID`, `WhatsApp_Oficial`, `clinic_slug`, nombre asistente, etc.).
3. **`Agregar a DB Agentes Dental`** (`Google Sheets`, append): registra la clínica en la hoja `DB AGENTES DENTAL` (campos base + `estado=DENTAL`).
4. **`Confirmar al Cliente`** (`HTTP Request`, Evolution API): envía WhatsApp de confirmación al número del formulario.
5. **Creación de Sheet de la clínica:**
   - `Crear Sheet Dental` (Google Sheets API) crea el spreadsheet `CONTROL CITAS DENTISTA - <Clínica>`.
   - `Compartir Sheet con Dental` (Drive permissions) comparte con el email de contacto.
   - `Preparar Crear Sheet` (`Code`) arma payloads de estructura.
   - `Configurar Sheet Citas` + `A�adir Headers Citas` crea pestaña/encabezados `Citas` (13 columnas).
   - `Crear Pestaña Pacientes` + `Añadir Headers Pacientes` crea pestaña/encabezados `Pacientes`.
6. **Clonado/parametrización de workflows plantilla (n8n API, local):**
   - `GET * Template` obtiene JSON de plantillas: Alertas (`99`), Recordatorios (`20`), Limpieza (`22`), Asistencia (`21`), Recepcionista (`11`), CalendarOps (`10`).
   - `Preparar Todos` (`Code`) inyecta config de clínica (`sheets_id`, `calendar_id`, `whatsapp_instance/clinic_slug`, timezone/country, nombres) y limpia `webhookId` en webhooks clonados.
   - `Crear/Activar *` crea workflows clonados vía `POST /api/v1/workflows` y los activa.
   - `Inyectar AlertasID` + `Fix CalendarOps Ref` enlaza `errorWorkflow`/referencias (CalendarOps dentro del Recepcionista) y hace `PUT` del recepcionista final.
   - `GET Recepcionista Final` + `Duplicar y Configurar Workflows` (`Code`) obtiene el webhook/path final del recepcionista clonado.
7. **Provisioning WhatsApp (Evolution API):**
   - `Crear Instancia WA` crea instancia (`WHATSAPP-BAILEYS`, `qrcode=true`).
   - `Configurar Webhook WA` apunta eventos `MESSAGES_UPSERT` al webhook del recepcionista clonado.
8. **Cierre:**
   - `Guardar IDs en DB` (`Google Sheets`, update por `clinic_slug`) guarda `sheets_id`, `Calendar_ID`, IDs de workflows creados y URL webhook.
   - `Notificar Admin Setup Completo` (Evolution API) y `Notificar Admin1` (SMTP/email) notifican al equipo.

## Entradas y salidas

- **Entradas:** nueva fila del formulario (Google Sheets Trigger) con datos de clínica/contacto/IDs operativos (`Calendar_ID`, WhatsApp oficial, email, teléfono, etc.).
- **Salidas:**
  - Fila creada/actualizada en `DB AGENTES DENTAL`.
  - Nuevo Google Spreadsheet de clínica con pestañas `Citas` y `Pacientes` y headers oficiales.
  - Workflows DentaPlus clonados/activos para la clínica (10/11/20/21/22/99 según plantilla).
  - Instancia Evolution API creada y webhook configurado.
  - Notificaciones WhatsApp/email al cliente y al admin.

## Dependencias

- **n8n local (Docker):** API REST `http://host.docker.internal:5678/api/v1/workflows/*` (requiere `X-N8N-API-KEY` / `{{ $env.N8N_API_KEY }}`).
- **Evolution API:** `http://host.docker.internal:8080` (crear instancia, set webhook, enviar texto; header `apikey`).
- **Google Sheets/Drive APIs:** crear/estructurar/compartir spreadsheet; trigger OAuth2; operaciones de DB con Service Account/OAuth2 según nodo.
- **SMTP:** notificación por correo al admin.
- **Plantillas DentaPlus existentes en n8n:** IDs de plantilla configurados como placeholders en el JSON sanitizado.

## Manejo de errores y alertas

- `settings.errorWorkflow` apunta al workflow de alertas (placeholder `TU_ERROR_WORKFLOW_ID` en la plantilla sanitizada).
- El flujo crea/activa un workflow de alertas por clínica y lo inyecta como `errorWorkflow` en los clones.
- El flujo continúa con notificación de “pendientes manuales” (QR, compartir Sheet con service account, prueba completa); estos pasos no se automatizan completamente en este JSON.

## Variables / placeholders sanitizados

- Workflow: `id=TU_WORKFLOW_ID`, `errorWorkflow=TU_ERROR_WORKFLOW_ID`.
- Credenciales n8n: `<TU_CREDENTIAL_ID>` / `<TU_*_CREDENTIAL_NAME>` (sin IDs reales).
- Google Sheets/DB: `<TU_FORM_RESPONSES_SHEET_ID>`, `<TU_DB_AGENTES_SHEET_ID>`.
- n8n API: `{{ $env.N8N_API_KEY }}` en header `X-N8N-API-KEY`.
- Evolution API: `<REDACTED_EVOLUTION_API_KEY>`, instancia admin `<TU_EVOLUTION_INSTANCE_ADMIN>`.
- Plantillas origen: `<TU_TEMPLATE_ALERTAS_WORKFLOW_ID>`, `<TU_TEMPLATE_RECORDATORIOS_WORKFLOW_ID>`, `<TU_TEMPLATE_LIMPIEZA_WORKFLOW_ID>`, `<TU_TEMPLATE_ASISTENCIA_WORKFLOW_ID>`, `<TU_TEMPLATE_RECEPCIONISTA_WORKFLOW_ID>`, `<TU_TEMPLATE_CALENDAR_OPS_WORKFLOW_ID>`.
- Contacto admin: `<TU_EMAIL_ADMIN>`, `<TU_ADMIN_WHATSAPP_NUMBER>`.
- Datos de clínica: provienen del formulario (`clinic_slug`, `Calendar_ID`, email, teléfono, WhatsApp, etc.) y no deben hardcodearse con datos reales.

## Notas de despliegue local

1. Importar `workflows/00-core-onboarding-automatico.json` en n8n local.
2. Reemplazar placeholders (`TU_*`, `<REDACTED_*>`) por IDs/credenciales reales del entorno local.
3. Configurar credenciales: Google Sheets Trigger OAuth2, Google Service Account/Sheets OAuth2, SMTP.
4. Verificar acceso de n8n a `host.docker.internal:5678` (API n8n) y `host.docker.internal:8080` (Evolution API).
5. Confirmar IDs reales de workflows plantilla DentaPlus y de la DB de agentes/formulario.
6. Activar solo cuando se valide en entorno de prueba; este flujo crea recursos reales (sheets, workflows, instancias/webhooks).
7. Antes de commitear cambios, re-sanitizar y validar que no queden secretos.
