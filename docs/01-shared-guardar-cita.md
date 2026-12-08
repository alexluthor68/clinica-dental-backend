# 01 - [SHARED] DentaPlus - Guardar Cita

Sub-workflow compartido en **n8n** invocado mediante `Execute Workflow Trigger` para registrar o actualizar pacientes en la pestaña `Pacientes` y anexar citas confirmadas en la pestaña `Citas` de Google Sheets.

## Arquitectura y Flujo de Nodos

1. **`Execute Workflow Trigger` (`inputSource: passthrough`):** Recibe los datos de entrada desde otros workflows (como el agente recepcionista o reservas web), ya sea como campos directos o serializados en `query` como JSON string.
2. **`Registrar o Actualizar Cliente` (Google Sheets — `appendOrUpdate` en `Pacientes`):**
   - Hace coincidir por la columna `Telefono` (limpiando caracteres no numéricos).
   - Genera un `ID` con prefijo `PAC-` y timestamp (`yyyyMMddHHmmss`), registra `Nombre`, `Telefono`, `Email`, `Fecha_nacimiento` y `Fecha_registro` (`yyyy-MM-dd HH:mm:ss`).
   - Define `Notas` según el origen (`Reserva realizada desde la web` si `canal === 'web'`; en caso contrario, `Reserva realizada desde whatsapp`).
3. **`Guardar en Citas` (Google Sheets — `append` en `Citas`):**
   - Registra `ID` (`yyyyMMddHHmmss`), `Event_ID_Google`, `Paciente_Nombre`, `Paciente_Telefono`, `Fecha_Cita`, `Hora_Cita`, `Tipo_Cita` (por defecto `Consulta General`), `Estado` (`Confirmada` por defecto), `Fecha_creacion` e inicializa `Recordatorio_24h`, `Recordatorio_12h` y `Recordatorio_1h` en `false`.
   - Normaliza el campo `Notas` eliminando frases de origen repetidas o prefijos duplicados del servicio/odontólogo, estructurando `Odontólogo: <valor>` (o `Sin preferencia`) y anexando `Detalle: <observaciones>` si aplica.
4. **`Confirmar exito` (Code):** Retorna `{ "success": true, "message": "Cita guardada exitosamente. Paciente registrado/actualizado en base de datos." }`.

## Claves Esperadas en la Entrada

- **Identificación y contacto:** `patient_name` / `nombre`, `patient_phone` / `telefono`, `patient_email` / `email`, `fecha_nacimiento`.
- **Datos de la cita:** `service` (tipo de cita), `appointment_date` (`Fecha_Cita`), `appointment_time` (`Hora_Cita`), `google_event_id` / `eventId` / `event_id` / `id`, `status` / `estado`.
- **Notas y contexto:** `notes` / `notas`, `observaciones` / `motivo` / `detalle`, `canal` (`whatsapp` o `web`) y `sheets_id`.

## Seguridad y Sanitización

- Los identificadores de hoja (`<REDACTED>`), credenciales de Service Account (`googleApi`), `errorWorkflow`, `versionId`, `instanceId`, `id` del workflow y `pinData` se mantienen sanitizados en el repositorio.