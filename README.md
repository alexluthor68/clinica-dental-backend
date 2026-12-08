# Clínica DentaPlus — Backend y Workflows de Automatización (n8n)

Repositorio del backend y flujos de automatización para **Clínica DentaPlus**, integrando **n8n**, **Evolution API** (WhatsApp), **Google Sheets**, **Google Calendar** y **OpenAI**.

## Documentación y Workflows

- **11 - Agente Recepcionista (Jana):** [Documentación técnica](docs/11-agent-recepcionista.md) · [Workflow JSON](workflows/11-agent-recepcionista.json)
- **20 - Recordatorios Automáticos por WhatsApp (CRON):** Workflow programado cada hora para leer citas desde Google Sheets, evaluar ventanas horarias de recordatorio (24h, 12h y 1h), enviar notificaciones por WhatsApp mediante Evolution API y actualizar el estado de envío para evitar duplicados.
- **01 - Guardar Cita (Shared):** [Documentación técnica](docs/01-shared-guardar-cita.md) · [Workflow JSON](workflows/01-shared-guardar-cita.json)
- **11 - Agente Recepcionista (Jana):** [Documentación técnica](docs/11-agent-recepcionista.md) · [Workflow JSON](workflows/11-agent-recepcionista.json)
- **02 - Webhook Reserva Landing (Shared):** [Documentación técnica](docs/02-shared-webhook-reserva-landing.md) · [Workflow JSON](workflows/02-shared-webhook-reserva-landing.json)

---

## Recordatorios Automáticos por WhatsApp (n8n)

Workflow programado (`CRON` cada hora) en n8n para leer citas desde Google Sheets, evaluar ventanas horarias de recordatorio (24h, 12h y 1h), enviar notificaciones por WhatsApp mediante Evolution API y actualizar el estado de envío para evitar duplicados.

### Arquitectura y funcionamiento

1. **Disparador (`Ejecutar Cada Hora`):** Ejecuta el flujo cada hora según la zona horaria configurada (`America/Bogota`).
2. **Configuración centralizada (`Config Clinica`):** Define los parámetros de la clínica, el ID de la hoja de cálculo, la instancia de WhatsApp, el código de país y los rangos de horas de cada recordatorio.
3. **Lectura y cálculo (`Leer Citas` -> `Calcular Horas Restantes`):** Obtiene las filas de la pestaña `Citas`, normaliza fechas y horas, calcula `horas_restantes` respecto a la hora actual y determina si la cita cae dentro de las ventanas de `24h`, `12h` o `1h`.
4. **Filtrado por ventana:** Evalúa que la cita no esté `Cancelada` ni `Completada`, que el recordatorio correspondiente no haya sido enviado aún (`false` o vacío) y que `en_ventana_*` sea `true`.
5. **Generación y envío (`Generar Mensaje` -> `Enviar texto`):** Construye el mensaje según el tipo de recordatorio (`24h`, `12h` o `1h`), limpia y formatea el teléfono (`<codigo_pais><numero>@s.whatsapp.net`) y envía el texto a Evolution API.
6. **Decisión y marcado en Sheets (`Decidir Recordatorio` -> `Decidir 24h` -> `Marcar Recordatorio...`):** Identifica el tipo de recordatorio enviado y actualiza únicamente la columna correspondiente (`Recordatorio_1h`, `Recordatorio_24h` o `Recordatorio_12h`) a `TRUE` usando el `ID` de la cita.

### Estructura requerida en Google Sheets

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

### Valores que debes completar al importar la plantilla

Antes de publicar o activar el workflow en tu instancia de n8n, revisa y completa estos elementos:

- **En `Config Clinica`:**
  - `sheets_id`: reemplaza `'TU_SHEETS_ID_DENTAPLUS'` por el ID real de tu hoja de Google Sheets.
  - `clinic_name`, `clinic_address`, `timezone`, `whatsapp_instance` y `country_code`: ajusta según los datos de tu clínica y tu entorno.
  - `reminder_24h_min` / `reminder_24h_max`, `reminder_12h_min` / `reminder_12h_max`, `reminder_1h_min` / `reminder_1h_max`: rangos en horas para capturar cada recordatorio según la frecuencia del CRON.
- **En nodos de Google Sheets (`Leer Citas`, `Marcar Recordatorio Enviado`, `Marcar Recordatorio 12h`, `Marcar Recordatorio 24h`):**
  - Asigna tu credencial de Google Service Account (`googleApi`) con permisos de lectura y escritura sobre la hoja.
- **En `Enviar texto`:**
  - `URL`: verifica que apunte a tu instancia de Evolution API (por defecto usa `http://host.docker.internal:8080/message/sendText/` + `whatsapp_instance`, útil cuando n8n corre en Docker y accede al host o a otro contenedor por ese nombre; cámbiala si tu Evolution API está en otra dirección o red).
  - `Header apikey`: reemplaza `<REDACTED>` por la API key real de tu instancia de Evolution API.

### Pruebas y puesta en marcha

1. Importa el archivo JSON del workflow en n8n.
2. Configura las credenciales y variables indicadas arriba.
3. Guarda el workflow y déjalo en estado `Published` (`ACTIVE`).
4. Para probar una ventana manualmente, crea o ajusta una fila en `Citas` con una fecha/hora dentro del rango deseado (por ejemplo, a ~24h, ~12h o ~1h de la hora actual), con el teléfono completo y el campo `Recordatorio_*` vacío o `false`.
5. Ejecuta el workflow y verifica que llegue el mensaje de WhatsApp y que la columna correspondiente quede en `TRUE`.

### Seguridad y sanitización

Este repositorio contiene una versión sanitizada del workflow (`TU_SHEETS_ID_DENTAPLUS`, `<REDACTED>`, identificadores de instancia/credenciales limpiados y sin `pinData` ni datos reales de pacientes). No subas claves API, tokens, IDs reales de hojas ni datos personales de pacientes al repositorio.