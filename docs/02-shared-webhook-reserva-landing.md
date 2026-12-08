# 02 - [SHARED] DentaPlus - Webhook Reserva Landing

Workflow puente en **n8n** expuesto mediante un webhook `POST` para recibir reservas enviadas desde la landing page de **Clínica DentaPlus** e invocar el sub-workflow compartido `01 - [SHARED] DentaPlus - Guardar Cita`.

## Arquitectura y Flujo de Nodos

1. **`Webhook` (`POST`, `typeVersion: 2.1`):**
   - Recibe solicitudes `POST` en la ruta configurada (`path` sanitizado en el repositorio) con `allowedOrigins: "*"`.
2. **`Call '01 - [SHARED] DentaPlus - Guardar Cita'` (`executeWorkflow`, `typeVersion: 1.3`):**
   - Invoca el sub-workflow `01 - [SHARED] DentaPlus - Guardar Cita` para registrar o actualizar el paciente en `Pacientes` y guardar la cita en `Citas` dentro de Google Sheets.
   - Mantiene `convertFieldsToString: true` y `pinData: {}`.

## Consideraciones de Integración

- **Payload desde la landing:** Envía los datos de la reserva en el cuerpo (`body`) de la petición `POST` (por ejemplo: nombre, teléfono, correo, fecha y hora de cita, servicio, notas/observaciones, `canal: "web"` y el identificador de hoja correspondiente).
- **Activación y entorno:** El archivo exportado figura con `"active": false`; al importarlo en tu instancia de n8n, verifica el `path` del webhook, enlaza el sub-workflow `01` y activa el flujo.

## Seguridad y Sanitización

- Los valores sensibles o específicos de instancia (`path`, `webhookId`, `workflowId`, `cachedResultUrl`, `versionId`, `instanceId`, `id` del workflow y tag) se encuentran reemplazados por `<REDACTED>`.