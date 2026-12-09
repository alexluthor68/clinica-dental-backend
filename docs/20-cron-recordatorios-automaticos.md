# 20 - [CRON] DentaPlus - Recordatorios Automaticos

Workflow programado (`CRON` cada hora) en **n8n** para leer las citas agendadas en **Google Sheets**, evaluar ventanas horarias de recordatorio (`24h`, `12h` y `1h`), enviar notificaciones por **WhatsApp** mediante **Evolution API** y actualizar el estado de envío en la hoja para evitar duplicados.

## Arquitectura y Flujo de Nodos

1. **Disparador (`Ejecutar Cada Hora`):** Ejecuta el flujo cada hora (`Schedule Trigger`) según la zona horaria configurada en el workflow (`America/Bogota`).
2. **Configuración centralizada (`Config Clinica`):** Define en un único nodo `Code` los parámetros operativos: `clinic_name`, `clinic_address`, `timezone`, `sheets_id`, `sheets_tab_name` (`Citas`), `whatsapp_instance`, `country_code` (`57`) y los rangos horarios de cada ventana (`23–25h`, `11–13h`, `0.5–1.5h`).
3. **Lectura y cálculo (`Leer Citas` $\rightarrow$ `Calcular Horas Restantes`):**
   - Lee todas las filas de la pestaña `Citas` con reintento automático (`retryOnFail: true`, espera de 5 segundos).
   - Normaliza fechas (`d/M/yyyy H:mm`, `yyyy-MM-dd H:mm`, `M/d/yyyy H:mm`, `dd/MM/yyyy HH:mm`) usando Luxon (`DateTime`) en la zona `America/Bogota`.
   - Valida que el teléfono tenga al menos 7 dígitos y calcula `horas_restantes` junto con las banderas booleanas `en_ventana_24h`, `en_ventana_12h` y `en_ventana_1h`.
4. **Filtrado en paralelo por ventana:**
   - Tres nodos `Filter` (`Filtrar Pendientes 24h`, `Filtrar Pendientes 12h` y `Filtrar Pendientes 1-2h`) evalúan en paralelo que:
     - `Estado` no sea `Cancelada` ni `Completada`.
     - El recordatorio correspondiente (`Recordatorio_24h`, `Recordatorio_12h` o `Recordatorio_1h`) esté en `false`.
     - La bandera `en_ventana_*` sea `true`.
5. **Generación y envío (`Generar Mensaje` $\rightarrow$ `Enviar texto`):**
   - Construye el mensaje personalizado según el tipo de recordatorio (`24h`, `12h` o `1h`), incluyendo dirección solo si `clinic_address` no está vacío.
   - Limpia el teléfono, antepone el código de país (`country_code`) y lo formatea como `<codigo_pais><numero>@s.whatsapp.net`.
   - Envía la petición `POST` a Evolution API (`http://host.docker.internal:8080/message/sendText/{whatsapp_instance}`).
6. **Decisión y marcado en Google Sheets (`Decidir Recordatorio` $\rightarrow$ `Decidir 24h` $\rightarrow$ `Marcar Recordatorio...`):**
   - Enruta según `tipo_recordatorio` (`1h`, `24h` o `12h`) y actualiza únicamente la columna correspondiente (`Recordatorio_1h`, `Recordatorio_24h` o `Recordatorio_12h`) a `TRUE` haciendo coincidencia por la columna `ID`.

## Estructura Requerida en Google Sheets

- **Libro:** `CONTROL CITAS DENTISTA`
- **Pestaña:** `Citas`
- **Columnas esperadas:**
  - `ID`
  - `Event_ID_Google`
  - `Paciente_Nombre`
  - `Paciente_Telefono`
  - `Fecha_Cita` (formatos soportados: `dd/MM/yyyy`, `d/M/yyyy`, `yyyy-MM-dd`, `M/d/yyyy`)
  - `Hora_Cita` (formatos soportados: `H:mm`, `HH:mm`)
  - `Tipo_Cita`
  - `Estado` (se excluyen `Cancelada` y `Completada`; las celdas vacías se admiten)
  - `Notas`
  - `Recordatorio_24h`
  - `Recordatorio_12h`
  - `Recordatorio_1h`
  - `Fecha_creacion`

## Valores que Debes Completar al Importar la Plantilla

- **En `Config Clinica`:**
  - `sheets_id`: reemplaza `'TU_SHEETS_ID_DENTAPLUS'` por el ID real de tu hoja de Google Sheets.
  - `clinic_name`, `clinic_address`, `timezone`, `whatsapp_instance` y `country_code`: ajusta según los datos de tu clínica y tu instancia de Evolution API.
- **En nodos de Google Sheets (`Leer Citas`, `Marcar Recordatorio Enviado`, `Marcar Recordatorio 12h`, `Marcar Recordatorio 24h`):**
  - Asigna tu credencial de Google Service Account (`googleApi`) con permisos de lectura y escritura sobre el libro.
- **En `Enviar texto`:**
  - `URL`: verifica que apunte a tu instancia de Evolution API (`http://host.docker.internal:8080/message/sendText/` + `whatsapp_instance` para entornos Docker locales).
  - `Header apikey`: reemplaza `<REDACTED>` por la API key real de tu instancia de Evolution API.
- **En Configuración del Workflow (`Settings`):**
  - `errorWorkflow`: reemplaza `'TU_ERROR_WORKFLOW_ID'` por el ID de tu workflow de alertas de error (`99 - [OPS] DentaPlus - Alertas de Error`).

## Pruebas y Puesta en Marcha

1. Importa `workflows/20-cron-recordatorios-automaticos.json` en n8n.
2. Completa las credenciales y variables listadas arriba.
3. Guarda el workflow y déjalo en estado `ACTIVE`.
4. Para probar manualmente una ventana, ajusta una fila de prueba en `Citas` con una fecha/hora a ~24h, ~12h o ~1h de la hora actual, teléfono válido y `Recordatorio_*` vacío o `false`.
5. Ejecuta el workflow y confirma la recepción del mensaje en WhatsApp y el marcado en `TRUE` en la hoja.

## Seguridad y Sanitización

- Los identificadores reales (`TU_SHEETS_ID_DENTAPLUS`, `TU_GOOGLE_SERVICE_ACCOUNT_ID`, `<REDACTED>`, `TU_ERROR_WORKFLOW_ID`, `TU_INSTANCE_ID`, `TU_WORKFLOW_ID`) han sido sanitizados.
- No contiene `pinData` ni datos personales de pacientes.
