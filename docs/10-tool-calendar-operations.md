# 10 - [TOOL] DentaPlus - Calendar Operations

Sub-workflow herramienta (`TOOL`) en **n8n** encargado de gestionar todas las operaciones contra **Google Calendar API v3** para **Clínica DentaPlus**: consulta de disponibilidad, agendamiento, reagendamiento y cancelación de citas. Es invocado principalmente por el agente recepcionista (`11 - [AGENT] DentaPlus - Recepcionista`) y otros flujos del sistema.

## Arquitectura y Flujo de Nodos

1. **`Execute Workflow Trigger` (`typeVersion: 1.1`):**
   - Define el contrato de entrada con los parámetros: `operation`, `calendarId`, `timeMin`, `timeMax`, `nombreCliente`, `descripcion`, `start`, `end` y `eventId`.
2. **`Switch Operation` (`typeVersion: 3.2`):**
   - Evalúa `$json.operation` (sin distinción entre mayúsculas y minúsculas) y enruta hacia una de las cuatro ramas:
     - `availability` $\rightarrow$ `GET Events` $\rightarrow$ `Procesar Disponibilidad`
     - `create` $\rightarrow$ `Preparar Body POST` $\rightarrow$ `POST Event`
     - `update` $\rightarrow$ `Preparar Body PATCH` $\rightarrow$ `PATCH Event`
     - `delete` $\rightarrow$ `DELETE Event`

## Detalle de Operaciones Soportadas

### 1. Consultar disponibilidad (`operation: "availability"`)
- **`GET Events`:** Consulta `GET https://www.googleapis.com/calendar/v3/calendars/{calendarId}/events` con `singleEvents=true`, `orderBy=startTime`, `timeZone=America/Bogota`, `timeMin` y `timeMax`. Si no se envía `calendarId`, usa `'primary'`. Tiene `neverError: true` para capturar errores de formato RFC3339 sin interrumpir el flujo.
- **`Procesar Disponibilidad` (nodo `Code`):**
  - Valida posibles errores devueltos por Google Calendar API y retorna un mensaje guía con ejemplo RFC3339 (`2026-05-04T10:00:00-05:00`).
  - Evalúa solapamientos contra la ventana `[timeMin, timeMax]` (`eStart < timeMax && eEnd > timeMin`), soportando tanto eventos con hora (`dateTime`) como eventos de día completo (`date`).
  - Devuelve `slotAvailable` (`boolean`), `slotSummary` (`"LIBRE"` o `"OCUPADO por: ..."`), `overlappingCount`, `totalEvents` y `checkedWindow`.

### 2. Crear cita (`operation: "create"`)
- **`Preparar Body POST` (nodo `Code`):** Construye el JSON del evento en zona horaria `America/Bogota`:
  - `summary`: `'CITA ODONTOLÓGICA - ' + paciente + ' (' + servicio + ')'` (toma `nombrePaciente`, `patient_name` o `nombreCliente`, y `servicio` o `service`, con valor por defecto `'Consulta Odontológica'`).
  - `description`: `'Paciente: ' + paciente + '\nTratamiento: ' + servicio`.
  - `start` / `end`: `{ dateTime, timeZone: 'America/Bogota' }`.
- **`POST Event`:** Envía `POST /calendars/{calendarId}/events` y retorna el objeto del evento creado (incluyendo su `id` de Google Calendar).

### 3. Reagendar cita (`operation: "update"`)
- **`Preparar Body PATCH` (nodo `Code`):** Construye el payload parcial con los nuevos `start` y `end` en `America/Bogota`.
- **`PATCH Event`:** Ejecuta `PATCH /calendars/{calendarId}/events/{eventId}` para actualizar el horario del evento existente.

### 4. Cancelar cita (`operation: "delete"`)
- **`DELETE Event`:** Ejecuta `DELETE /calendars/{calendarId}/events/{eventId}` para eliminar el evento del calendario.

## Requisitos de Configuración al Importar

- **Credencial Google Service Account (`googleApi`):** Asignar una credencial válida en los nodos `GET Events`, `POST Event`, `PATCH Event` y `DELETE Event` con permisos de lectura y escritura sobre el calendario de la clínica.
- **Formato de fechas:** Todas las marcas de tiempo (`timeMin`, `timeMax`, `start`, `end`) deben enviarse en formato **ISO 8601 / RFC3339** con desplazamiento horario de Bogotá (por ejemplo, `2026-12-10T14:30:00-05:00`).
- **Política de llamada:** Configurado con `"callerPolicy": "workflowsFromSameOwner"` para permitir su invocación desde otros workflows del mismo propietario en n8n.

## Seguridad y Sanitización

- Los identificadores del workflow, versiones, credenciales (`googleApi`), etiquetas y metadatos de proyecto/propietario se encuentran reemplazados por `<REDACTED>`.
- No contiene `pinData` ni información personal de pacientes.
