# 21 - [CRON] DentaPlus - Recordatorio Asistencia

Workflow programado (`CRON` diario a las 7:00 AM) en **n8n** encargado de gestionar la **confirmación activa de asistencia (2 horas antes de la cita)** para **Clínica DentaPlus**, marcando automáticamente como `Posible No Asistencia` en Google Sheets (`CONTROL CITAS DENTISTA`) si el paciente no responde dentro de los **45 minutos** posteriores al envío.

## Arquitectura y Flujo de Nodos

1. **Disparador diario (`7:00 Diario`):** Se ejecuta todos los días a las `07:00` en la zona horaria `America/Bogota`.
2. **Configuración centralizada (`Config Clinica`):** Define los parámetros operativos del flujo:
   - `clinic_name`: `'Clínica DentaPlus'`
   - `timezone`: `'America/Bogota'`
   - `sheets_id`: `'TU_SHEETS_ID_DENTAPLUS'`
   - `sheets_tab_name`: `'Citas'`
   - `whatsapp_instance`: `'dentaplus-principal'`
   - `country_code`: `'57'`
   - `reminder_anticipation_hours`: `2` (horas antes de la cita para solicitar confirmación)
   - `reminder_wait_minutes`: `45` (ventana de espera antes de marcar posible inasistencia)
3. **Lectura y filtrado de agenda del día (`Leer Citas` $\rightarrow$ `Filtrar Citas de Hoy`):**
   - Lee las filas de la pestaña `Citas` del libro `CONTROL CITAS DENTISTA` con reintento automático (`retryOnFail`).
   - Normaliza `Fecha_Cita` y `Hora_Cita` (`d/M/yyyy H:mm`, `yyyy-MM-dd H:mm`, `M/d/yyyy H:mm`, `dd/MM/yyyy HH:mm`) en `America/Bogota` y filtra las citas del **día en curso** con `Estado` activo (`''`, `'Confirmada'`, `'Pendiente'`, `'Agendada'`) y teléfono válido (`Paciente_Telefono`).
   - Calcula `reminderAt = citaDt - 2 horas` y descarta citas cuya hora de recordatorio ya pasó o está a menos de 5 minutos.
4. **Espera programada hasta 2 horas antes (`Esperar Hasta Recordatorio`):**
   - Pausa cada cita individualmente (`Wait` en modo `specificTime`) hasta el instante exacto `reminderAt` (2 horas antes de la consulta).
5. **Solicitud de confirmación por WhatsApp (`Enviar Recordatorio WhatsApp`):**
   - Envía una petición `POST` vía **Evolution API** (`/message/sendText/{whatsapp_instance}`) solicitando al paciente confirmar con **SÍ** o liberar/reprogramar con **NO**.
6. **Registro de envío y ventana de espera (`Marcar Recordatorio Enviado` $\rightarrow$ `Esperar Respuesta`):**
   - Actualiza la columna `Estado` de la cita (identificada por `.item.json.ID`) a `'Recordatorio Enviado'` en Google Sheets.
   - Espera `45` minutos (`reminder_wait_minutes`) para dar margen a que el paciente responda y el agente recepcionista actualice el estado en la hoja.
7. **Verificación de respuesta y marcado de riesgo (`Leer Estado Actual` $\rightarrow$ `Verificar Estado` $\rightarrow$ `Sigue Sin Confirmar` $\rightarrow$ `Marcar Posible No Asistencia`):**
   - Vuelve a consultar la hoja `Citas` tras cumplirse los 45 minutos.
   - Si el `Estado` de la cita sigue siendo `'Recordatorio Enviado'`, actualiza la columna `Estado` a `'Posible No Asistencia'`. Si el paciente ya confirmó (`'Confirmada'`) o canceló (`'Cancelada'`), toma la rama `false` y respeta el estado registrado.

## Interacción con Otros Workflows del Sistema

- **Con `11 - [AGENT] DentaPlus - Recepcionista`:** Cuando el paciente responde `"SÍ"` o `"NO"` al WhatsApp dentro de los 45 minutos, el agente procesa la respuesta y actualiza el `Estado` en Google Sheets, evitando que este workflow lo marque como `'Posible No Asistencia'`.
- **Con `20 - [CRON] DentaPlus - Recordatorios Automaticos`:** El flujo `20` envía recordatorios informativos a `24h`, `12h` y `1h` sin alterar la columna `Estado`, mientras este flujo `21` gestiona específicamente la confirmación interactiva a las `2h` y la transición de `Estado`.

## Valores que Debes Completar al Importar la Plantilla

- **En `Config Clinica`:**
  - `sheets_id`: reemplaza `'TU_SHEETS_ID_DENTAPLUS'` por el ID real del libro `CONTROL CITAS DENTISTA`.
  - `whatsapp_instance`, `clinic_name`, `timezone` y `country_code`: ajusta según tu entorno.
- **En nodos de Google Sheets (`Leer Citas`, `Marcar Recordatorio Enviado`, `Leer Estado Actual`, `Marcar Posible No Asistencia`):**
  - Asigna tu credencial de Google Service Account (`googleApi`).
- **En `Enviar Recordatorio WhatsApp`:**
  - `Header apikey`: reemplaza `'<REDACTED>'` por la API key real de tu instancia de Evolution API.
- **En Configuración del Workflow (`Settings`):**
  - `errorWorkflow`: reemplaza `'TU_ERROR_WORKFLOW_ID'` por el ID del workflow `99 - [OPS] DentaPlus - Alertas de Error`.

## Seguridad y Sanitización

- Todos los identificadores sensibles (`TU_SHEETS_ID_DENTAPLUS`, `TU_GOOGLE_SERVICE_ACCOUNT_ID`, `<REDACTED>`, `TU_ERROR_WORKFLOW_ID`) han sido sanitizados.
- No contiene `pinData` ni datos personales de pacientes.
