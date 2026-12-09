# 99 - [OPS] DentaPlus - Alertas de Error

Workflow operativo (`OPS`) en **n8n** disparado por `Error Trigger` para capturar fallos en ejecuciones de otros workflows de **Clínica DentaPlus**, filtrar ciertos errores transitorios y enviar una notificación inmediata por **WhatsApp** mediante **Evolution API** al administrador.

## Arquitectura y Flujo de Nodos

1. **`Error Trigger` (`typeVersion: 1`):** Se activa automáticamente cuando ocurre un error no controlado en un workflow que tenga configurado este flujo como `errorWorkflow`.
2. **`Config Alertas` (`Set`, `typeVersion: 3.2`):** Define los parámetros operativos de notificación:
   - `clinic_name`: `'Clínica DentaPlus'`
   - `timezone`: `'America/Bogota'`
   - `admin_phone`: `'<REDACTED>'`
   - `country_code`: `'57'`
   - `whatsapp_instance`: `'<REDACTED>'`
3. **`Formatear Alerta` (`Code`, `typeVersion: 2`):** Extrae de forma defensiva el nombre del workflow (`workflow.name`), el último nodo ejecutado (`execution.lastNodeExecuted` o `errorInfo.primaryError.nodeName`), el mensaje de error, el ID de ejecución (`execution.id`) y la marca de tiempo formateada en `es-CO` para la zona `America/Bogota`, armando `mensaje_alerta`.
4. **`Filtrar Errores Transitorios` (`IF`, `typeVersion: 2`):** Verifica con operador `and` que `mensaje_alerta` no contenga `'unavailable'` ni `'503'`. Solo las ejecuciones que cumplan ambas condiciones continúan hacia el envío.
5. **`HTTP Request` (`typeVersion: 4.4`):** Envía una petición `POST` a `http://host.docker.internal:8080/message/sendText/{whatsapp_instance}` con el header `apikey` y los parámetros `number` (`<country_code><admin_phone>@s.whatsapp.net`) y `text` (`mensaje_alerta`).

## Valores que Debes Completar al Importar la Plantilla

- **En `Config Alertas`:**
  - `admin_phone`: reemplaza `'<REDACTED>'` por el número de WhatsApp del administrador (sin el código de país, ya que se concatena con `country_code`).
  - `whatsapp_instance`: reemplaza `'<REDACTED>'` por el nombre de tu instancia activa en Evolution API.
  - `clinic_name`, `timezone` y `country_code`: ajusta según tu entorno si es necesario.
- **En `HTTP Request`:**
  - `Header apikey`: reemplaza `'<REDACTED>'` por la API key real de tu instancia de Evolution API.
  - `URL`: confirma que `http://host.docker.internal:8080/message/sendText/` sea accesible desde el contenedor o entorno donde corre n8n.
- **Vinculación en otros workflows:**
  - Asigna el ID de este workflow en la configuración `errorWorkflow` de los flujos que desees supervisar, y deja este workflow en estado `ACTIVE`.

## Seguridad y Sanitización

- Los valores sensibles (`admin_phone`, `whatsapp_instance`, `apikey`, `versionId`, `meta.instanceId`, `id` del workflow y `tags[].id`) han sido reemplazados por `<REDACTED>`.
- No contiene `pinData` ni datos personales de pacientes.
