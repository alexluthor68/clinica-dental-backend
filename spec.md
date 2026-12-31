# Spec: Clínica DentaPlus Backend (`clinica-dental-backend`)

## 1. Descripción General del Proyecto

Sistema backend y ecosistema de automatización para **Clínica DentaPlus**, diseñado para gestionar la recepción inteligente de pacientes vía WhatsApp, el agendamiento automatizado de citas médicas, la integración con Google Calendar y la sincronización de datos operativos en Google Sheets (`CONTROL CITAS DENTISTA`) mediante n8n, Evolution API v2 y una API en Node.js/Express.

---

## 2. Arquitectura de Workflows en n8n

Instancia local de n8n en Docker: `http://localhost:5678`.

El ecosistema se organiza por prefijo y etiqueta oficial. Los flujos `Compartido DentaPlus` son centrales y no se clonan; los flujos `Plantilla DentaPlus` se clonan por clínica durante el onboarding.

| Prefijo | Etiqueta oficial | Uso |
| --- | --- | --- |
| `00 - [CORE]` | `Ops Agencia` | Motor de onboarding automático. No se clona por clínica. |
| `01-02 - [SHARED]` | `Compartido DentaPlus` | Flujos centrales multi-clínica: `Guardar Cita` (`01`) y `Webhook Reserva Landing` (`02`). No se clonan. |
| `10-11 - [TOOL]/[AGENT]` | `Plantilla DentaPlus` | Herramientas y Agente Recepcionista clonables por clínica (`10` tools, `11` agente). |
| `20-22 - [CRON]` | `Plantilla DentaPlus` | Recordatorios automáticos (`20`), recordatorio de asistencia (`21`) y limpieza/cierre de citas (`22`). |
| `99 - [OPS]` | `Plantilla DentaPlus` | Manejo y alertas de errores. |

### A. Plantilla de Cliente (`Plantilla DentaPlus` — clonada por onboarding)

1. **`10 - [TOOL] DentaPlus - Calendar Operations`**: Subworkflow interno llamado como herramienta (`ai_tool`) por el agente recepcionista para consultar disponibilidad y gestionar Google Calendar.
2. **`11 - [AGENT] DentaPlus - Agente Recepcionista`**: Agente de IA conversacional encargado de agendar, reagendar, eliminar y modificar citas odontológicas vía WhatsApp.
3. **`20 - [CRON] DentaPlus - Recordatorios Automaticos`**: Envío programado de recordatorios al paciente mediante mensajes de texto a las 24, 12 y 1 hora antes de su cita.
4. **`21 - [CRON] DentaPlus - Recordatorio Asistencia`**: Ejecución diaria a las 7:00 AM. Revisa las citas del día, espera hasta dos horas antes y envía un WhatsApp interactivo al paciente pidiendo confirmación de asistencia. Si no responde, clasifica la cita como posible inasistencia.
5. **`22 - [CRON] DentaPlus - Limpieza y Cierre de Citas`**: Proceso nocturno (23:30) que realiza la limpieza y el cierre operativo en la hoja `CONTROL CITAS DENTISTA`, compartida entre el dueño de la clínica y la agencia.
6. **`99 - [OPS] DentaPlus - Alertas de Error`**: Monitoreo y alerta inmediata al administrador de la clínica y a la agencia ante cualquier fallo técnico en los workflows.

### B. Componentes Compartidos (`Compartido DentaPlus` — no se clonan)

- **`01 - [SHARED] DentaPlus - Guardar Cita`**: Workflow centralizado y compartido por todos los clientes del onboarding. Recibe dinámicamente el `sheets_id` de la clínica correspondiente para registrar citas en Google Sheets sin duplicar flujos. `Email` y `Fecha_nacimiento` leen `query` (parseado de forma segura) además de raíz/`body`; `Estado` usa `.first()?.json?.status` y `Confirmar exito` devuelve `{ ok: true, success: true, folio, status: 'confirmed', message }`.
- **`02 - [SHARED] DentaPlus - Webhook Reserva Landing`**: Punto de entrada compartido para reservas provenientes de la landing page; normaliza `body` a campos planos (con validación de domingo/festivo e idempotencia) y lo despacha hacia `Guardar Cita`. Rama `true`: `Call 01` → `Respuesta Confirmada` → `éxito`; rama `false`: `Bloqueado` → `bloqueado/datos inválidos`. Ambos `Respond to Webhook` usan `First Incoming Item` y devuelven `ok`, `folio`, `status` (`confirmed`/`blocked`), `message`. Ver `docs/02-shared-webhook-reserva-landing.md`.

### C. Operaciones de Agencia (`Ops Agencia`)

- **`00 - [CORE] DentaPlus - ONBOARDING AUTOMATICO`**: Motor de control que clona automáticamente los seis workflows operativos de `Plantilla DentaPlus` cuando se concreta la venta del paquete a una nueva clínica.

---

## 3. Esquema oficial Google Sheets (`CONTROL CITAS DENTISTA`)

### Pestaña `Pacientes`

`ID`, `Nombre`, `Telefono`, `Email`, `Fecha_nacimiento`, `Notas`, `Fecha_registro`.

### Pestaña `Citas` (13 columnas, en este orden)

1. `ID`
2. `Event_ID_Google`
3. `Paciente_Nombre`
4. `Paciente_Telefono`
5. `Fecha_Cita`
6. `Hora_Cita`
7. `Tipo_Cita`
8. `Estado`
9. `Notas`
10. `Recordatorio_24h`
11. `Recordatorio_12h`
12. `Recordatorio_1h`
13. `Fecha_creacion`

`Recordatorio_24h`, `Recordatorio_12h` y `Recordatorio_1h` se inicializan siempre como booleano `false`.

El flujo compartido `Guardar Cita` recibe el `sheets_id` de forma dinámica (sin IDs fijos). `Event_ID_Google` se completa con el `google_event_id`/`eventId` real devuelto por Google Calendar. En `Citas`, `Notas` se normaliza a `Odontólogo: …` y el contenido de `observaciones` se anexa como `Detalle: …`; en `Pacientes`, `Notas` registra el canal (`web` o `whatsapp`).

---

## 4. Arquitectura del Backend (Node.js y Express)

Microservicio encargado de exponer endpoints REST, validar payloads y servir como puente controlado entre aplicaciones externas, webhooks y n8n.

### Estructura de Directorios Objetivo

```text
clinica-dental-backend/
├── src/
│   ├── config/          # Variables de entorno y configuración general
│   ├── controllers/     # Lógica de negocio (citas, disponibilidad, webhooks)
│   ├── routes/          # Definición de rutas Express (/api/v1/...)
│   ├── services/        # Clientes HTTP hacia n8n, Google Sheets y Evolution API
│   └── server.js        # Punto de entrada de la aplicación Express
├── workflows/           # Exportaciones de n8n sanitizadas y versionables
│   └── 01-shared-guardar-cita.json
├── AGENTS.md            # Reglas operativas para agentes y desarrolladores
├── .env.example         # Plantilla de variables de entorno requeridas
├── .gitignore           # Exclusión de node_modules y .env
├── package.json
└── spec.md              # Fuente de verdad técnica (SDD)
```
### Contratos de API (Endpoints Iniciales)
1. **`POST /api/v1/appointments`**
   * **Propósito:** Recibir solicitudes de agendamiento externo (ej. Landing Page) y despacharlas hacia el flujo compartido de n8n `01 - [SHARED] DentaPlus - Guardar Cita`.
   * **Payload esperado (`JSON`):**
     ```json
     {
       "clinic_id": "string",
       "sheets_id": "string",
       "patient_name": "string",
       "patient_phone": "57XXXXXXXXXX",
       "service": "string",
       "appointment_date": "YYYY-MM-DD",
       "appointment_time": "HH:mm"
     }
     ```
2. **`GET /api/v1/availability`**
   * **Propósito:** Consultar horarios disponibles para una fecha y especialista dados.
3. **`POST /api/v1/webhook/whatsapp`**
   * **Propósito:** Punto de recepción normalizado para eventos entrantes de Evolution API v2 (verificando estructura `textMessage` y prefijo internacional `57`).

---

## 5. Reglas Técnicas y Convenciones Obligatorias
* **Formato telefónico:** Todos los números de WhatsApp deben normalizarse con el prefijo internacional `57` antes de enviarse a Evolution API v2.
* **Payload Evolution API v2:** Todo envío de mensaje de texto debe respetar estrictamente el objeto `textMessage`.
* **Seguridad:** Ninguna API Key o `sheets_id` productivo debe quedar quemado en el código fuente; todo debe inyectarse vía variables de entorno (`.env`).
* **Workflows versionables:** Toda exportación en `workflows/` debe sanitizarse con Python 3 antes de guardarse o commitearse: API Keys, tokens JWT (`X-N8N-API-KEY`), contraseñas, credential IDs y demás IDs sensibles se reemplazan por `{{ $env.N8N_API_KEY }}` o `<REDACTED>`. `.env` nunca se commitea.

### Reglas del Agente Recepcionista (`Preparar Sistema`)
* **Teléfono real:** Si `prep.phoneNumber` o `prep.sessionId` contiene `@lid`, no tiene dígitos o tiene más de 12 dígitos, se trata como ID interno: está prohibido registrarlo como teléfono y debe solicitarse un celular de 10 dígitos (normalizado con `57`) antes de `Registrar Cliente` y `Guardar Cita`.
* **Nombre real:** Si `cfg.paciente_nombre` está vacío, debe pedirse el nombre completo real; está prohibido usar `pushName`, emojis/símbolos sueltos, iniciales o textos no alfabéticos como nombre del paciente.
* **Servicio, notas y salida:** Los pedidos genéricos (ej. "cita odontológica") requieren confirmar un servicio concreto antes de agendar. El asistente siempre debe finalizar con un mensaje de texto claro y nunca confirmar acciones fallidas. En `Guardar Cita` debe enviar el `google_event_id` real, el odontólogo elegido en `notes` y los datos clínicos o de contexto en `observaciones`; el canal de origen se registra como `Reserva realizada desde whatsapp` o `Reserva realizada desde la web` en `Pacientes`.
* **Sin preferencia de odontólogo:** Si el paciente responde "sin preferencia", "cualquiera", "da igual" o equivalente (incluye "ninguno/ninguna", "no tengo preferencia", "el que sea", "indiferente"), el agente envía `notes: "Sin preferencia"` y no asigna odontólogo. En `01-shared-guardar-cita` (`Guardar en Citas.Notas`) se normaliza `rawNota` (trim + minúsculas + NFD sin acentos, colapsando espacios) y se mapean esos sinónimos (o vacío) a `Sin preferencia`; si no coincide, se conserva el nombre recortado (`trim`) sin alterar la regla de negocio.
* **Calendario mostrado al agente:** `Preparar Datos` marca domingos como `— CERRADO` en la lista de próximos días para evitar ofrecimiento de fechas no laborables.

### Reglas de Calendar Operations (`10-tool-calendar-operations`)
* **Gate duro domingos/festivos (create):** `Preparar Body POST` bloquea antes de `POST Event` si la fecha (`start`, zona `America/Bogota`, calculada con `Intl.DateTimeFormat` para el día de semana) cae en domingo (`dom`) o en la lista de festivos configurada; lanza `Error` con mensaje `"La clínica no atiende domingos ni festivos..."`. La ruta `availability`/`Procesar Disponibilidad` aplica la misma regla de negocio y responde `slotAvailable=false` + `error=true` sin golpear Calendar para crear.
* **Alertas de gate vs. fallas reales de API:** el gate es un bloqueo previo a Calendar (`lastNodeExecuted=Preparar Body POST`, sin ejecución de `POST Event`) y su mensaje indica domingo/festivo; llega al workflow de error (`99-ops-alertas-error`) como cualquier `Error` no filtrado. Una falla real de API ocurre en nodos HTTP de Calendar (`GET/POST/PATCH/DELETE Event`) tras pasar el gate/validación, con `lastNodeExecuted` en ese nodo y mensaje/status del servicio externo (no el texto de domingo/festivo).

## 6. Contrato de Reservas desde `landing/` (Modo Demo vs. Webhook)

* **Desacople por defecto:** `VITE_BOOKING_MODE=demo` es el valor por defecto. La landing corre sin n8n ni internet usando `demoBookingEngine.ts` (`localStorage`). El envío real solo se habilita con `VITE_BOOKING_MODE=webhook` **y** `VITE_BOOKING_WEBHOOK_URL` definido; si falta la URL, se aplica fallback limpio al demo local.
* **Variables de la landing:** `VITE_BOOKING_MODE`, `VITE_BOOKING_WEBHOOK_URL` (alias `VITE_N8N_WEBHOOK_URL`), `VITE_BOOKING_WEBHOOK_TOKEN` (opcional, header `x-webhook-token`; token de bajo privilegio, **nunca** `X-N8N-API-KEY`), `VITE_BOOKING_SHEETS_ID` (`sheets_id` del tenant) y `VITE_BOOKING_TIMEOUT_MS`.
* **Payload `POST` a `02` (campos planos esperados por `01`):** `sheets_id`, `canal: "web"`, `patient_name`, `patient_phone` (normalizado `57`), `patient_email`, `fecha_nacimiento`, `service`, `appointment_date` (`YYYY-MM-DD`), `appointment_time` (`HH:mm`), `status: "Confirmada"`, `notes` (odontólogo o `Sin preferencia`), `google_event_id`, más `observaciones`, `action`, `idempotency_key` y `source`. Headers: `Idempotency-Key` y `x-webhook-token` opcional.
* **Contrato de respuesta:** normalizar `ok`/`success`, `folio`/`cita_id`, `status` (`confirmed`, `conflict`, `blocked`) y `message`, mostrando en la UI el `message`, `folio` y `status` reales del backend cuando la respuesta HTTP es exitosa y `ok !== false`. La landing acepta el objeto JSON directo, un array de 1 elemento (`[{ ... }]`) o JSON serializado como texto (independiente de `Content-Type`), con texto plano como fallback seguro; el mensaje genérico/fallback queda reservado únicamente para errores de red o `catch`. En webhook real solo se despachan reservas nuevas (`create`), el resto devuelve `blocked` con mensaje claro.
* **Seguridad en producción:** CORS restringido al dominio de la landing, HTTPS, validación de token/idempotencia en `02`, lista blanca de `sheets_id` y sin secretos en `VITE_*`.

---
