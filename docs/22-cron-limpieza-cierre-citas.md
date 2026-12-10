# 22 - [CRON] DentaPlus - Limpieza y Cierre de Citas

Workflow programado (`CRON` diario a las 23:30) en **n8n** encargado de realizar el **cierre nocturno de citas del día** en Google Sheets (`CONTROL CITAS DENTISTA`, pestaña `Citas`) y de programar el **seguimiento post-tratamiento vía WhatsApp 3 días después** únicamente para los pacientes que asistieron a su consulta en **Clínica DentaPlus**.

## Arquitectura y Flujo de Nodos

1. **Disparador nocturno (`23:30 Diario`):** Se ejecuta todos los días a las `23:30` en la zona horaria `America/Bogota`.
2. **Configuración centralizada (`Config Clinica`):** Define los parámetros operativos del flujo:
   - `clinic_name`: `'Clínica DentaPlus'`
   - `timezone`: `'America/Bogota'`
   - `sheets_id`: `'TU_SHEETS_ID_DENTAPLUS'`
   - `sheets_tab_name`: `'Citas'`
   - `whatsapp_instance`: `'dentaplus-principal'`
   - `country_code`: `'57'`
   - `followup_wait_days`: `3` (días de espera posteriores a la cita antes de enviar el mensaje de valoración de salud)
3. **Lectura y evaluación de citas del día (`Leer Citas` $\rightarrow$ `Filtrar Citas Pasadas`):**
   - Lee las filas de la pestaña `Citas` del libro `CONTROL CITAS DENTISTA` con reintento automático (`retryOnFail`).
   - Normaliza `Fecha_Cita` y `Hora_Cita` (`d/M/yyyy H:mm`, `yyyy-MM-dd H:mm`, `M/d/yyyy H:mm`, `dd/MM/yyyy HH:mm`) en `America/Bogota` y selecciona las citas del **día en curso** cuya hora ya transcurrió.
   - Ignora citas que ya tienen un estado terminal (`'Cancelada'`, `'Completada'`, `'No Asistió'`).
   - Determina el estado de cierre (`estado_nuevo`):
     - Si el `Estado` actual es `'Posible No Asistencia'` (marcado previamente por el workflow `21` cuando el paciente no confirmó ni asistió), asigna `'No Asistió'`.
     - Para el resto de citas activas del día (`'Confirmada'`, `'Pendiente'`, `'Agendada'`, `'Recordatorio Enviado'` o vacío), asigna `'Completada'`.
4. **Actualización de cierre en Google Sheets (`Marcar Completada` — rama superior):**
   - Actualiza la columna `Estado` de cada cita procesada en Google Sheets usando `ID` como clave de coincidencia (`Completada` o `No Asistió`).
5. **Filtro de asistencia efectiva (`Asistio a la Cita` — rama inferior):**
   - Evalúa dos condiciones obligatorias (`AND`) antes de programar el seguimiento post-tratamiento:
     - `estado_nuevo === 'Completada'` (descarta automáticamente las citas cerradas como `'No Asistió'`).
     - `Paciente_Telefono` contiene al menos 7 dígitos válidos.
6. **Espera de 3 días y mensaje post-tratamiento (`Esperar N días` $\rightarrow$ `Seguimiento WhatsApp`):**
   - Pausa la ejecución durante `3` días (`followup_wait_days`) por cada paciente que asistió.
   - Envía una petición `POST` vía **Evolution API** (`/message/sendText/{whatsapp_instance}`) preguntando al paciente cómo se ha sentido y cómo va su evolución después del tratamiento odontológico, ofreciendo agendar un control si presenta alguna molestia.

## Interacción con Otros Workflows del Sistema

- **Con `21 - [CRON] DentaPlus - Recordatorio Asistencia`:** Si el paciente no respondió al recordatorio de 2 horas antes y el flujo `21` marcó su cita como `'Posible No Asistencia'`, este flujo `22` la cierra automáticamente a las 23:30 como `'No Asistió'` y omite el seguimiento post-tratamiento.
- **Con `11 - [AGENT] DentaPlus - Recepcionista`:** Las respuestas de los pacientes al mensaje de seguimiento post-tratamiento llegan al agente recepcionista para gestionar controles o resolver inquietudes clínicas.

## Valores que Debes Completar al Importar la Plantilla

- **En `Config Clinica`:**
  - `sheets_id`: reemplaza `'TU_SHEETS_ID_DENTAPLUS'` por el ID real del libro `CONTROL CITAS DENTISTA`.
  - `whatsapp_instance`, `clinic_name`, `timezone`, `country_code` y `followup_wait_days`: ajusta según tu entorno.
- **En nodos de Google Sheets (`Leer Citas`, `Marcar Completada`):**
  - Asigna tu credencial de Google Service Account (`googleApi`).
- **En `Seguimiento WhatsApp`:**
  - `Header apikey`: reemplaza `'<REDACTED>'` por la API key real de tu instancia de Evolution API.
- **En Configuración del Workflow (`Settings`):**
  - `errorWorkflow`: reemplaza `'TU_ERROR_WORKFLOW_ID'` por el ID del workflow `99 - [OPS] DentaPlus - Alertas de Error`.

## Seguridad y Sanitización

- Todos los identificadores sensibles (`TU_SHEETS_ID_DENTAPLUS`, `TU_GOOGLE_SERVICE_ACCOUNT_ID`, `<REDACTED>`, `TU_ERROR_WORKFLOW_ID`) han sido sanitizados.
- No contiene `pinData` ni datos personales de pacientes.
