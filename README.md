# Clínica DentaPlus — Backend y Workflows de Automatización (n8n)

Repositorio del backend y flujos de automatización para **Clínica DentaPlus**, integrando **n8n**, **Evolution API** (WhatsApp), **Google Sheets**, **Google Calendar** y **OpenAI**.

## Estructura del Repositorio

- `src/`: API backend en Node.js (configuración, controladores, rutas y servicios para Evolution API, Google Sheets y n8n).
- `workflows/`: Plantillas sanitizadas de los workflows de **n8n** en formato JSON (`kebab-case`).
- `docs/`: Documentación técnica detallada de cada workflow (arquitectura, nodos, parámetros, variables y pruebas).
- `landing/`: Landing page local en React + TypeScript + Tailwind CSS + Vite (sin Lovable), con Modo Demo Local y conexión a webhook n8n. Ver [README de landing](landing/README.md).

## Documentación y Workflows

- **00 - Onboarding Automático (Core):** [Documentación técnica](docs/00-core-onboarding-automatico.md) | [Workflow JSON](workflows/00-core-onboarding-automatico.json).
- **01 - Guardar Cita (Shared):** [Documentación técnica](docs/01-shared-guardar-cita.md) · [Workflow JSON](workflows/01-shared-guardar-cita.json).
- **02 - Webhook Reserva Landing (Shared):** [Documentacin tcnica](docs/02-shared-webhook-reserva-landing.md) | [Workflow JSON](workflows/02-shared-webhook-reserva-landing.json).
- **03 - Cierre y Limpieza de Citas (Shared):** [Documentacin tcnica](docs/03-shared-cierre-limpieza-citas.md) | [Workflow JSON](workflows/03-shared-cierre-limpieza-citas.json). Vive en *Paquete Clnica DentalPlus* (compartido, no se clona por tenant). Ejecucin diaria `00:15 America/Bogota`; en Docker (multi-tenant) usa `DENTAPLUS_SHEETS_IDS` (CSV) y/o entrada `sheets_id/sheets_ids` del trigger. `Preparar Sheets IDs` lee de forma tolerante Manual/Sub-workflow/Schedule; solo cierra vencidas `Confirmada/Confirmed` y respeta citas futuras y estados `Cancelada`/`Reagendada` (solo por accin explcita/webhook).
- **10 - Calendar Operations (Tool):** [Documentación técnica](docs/10-tool-calendar-operations.md) · [Workflow JSON](workflows/10-tool-calendar-operations.json).
- **11 - Agente Recepcionista (Jana):** [Documentación técnica](docs/11-agent-recepcionista.md) · [Workflow JSON](workflows/11-agent-recepcionista.json).
- **20 - Recordatorios Automáticos por WhatsApp (CRON):** [Documentación técnica](docs/20-cron-recordatorios-automaticos.md) · [Workflow JSON](workflows/20-cron-recordatorios-automaticos.json).
- **21 - Recordatorio de Asistencia 2h (CRON):** [Documentación técnica](docs/21-cron-recordatorio-asistencia.md) · [Workflow JSON](workflows/21-cron-recordatorio-asistencia.json).
- **22 - Limpieza y Cierre de Citas (CRON):** [Documentación técnica](docs/22-cron-limpieza-cierre-citas.md) · [Workflow JSON](workflows/22-cron-limpieza-cierre-citas.json).
- **99 - Alertas de Error (Ops):** [Documentación técnica](docs/99-ops-alertas-error.md) · [Workflow JSON](workflows/99-ops-alertas-error.json).

## Requisitos Generales al Importar Workflows

1. **Credenciales en n8n:** Configura tus credenciales de **Google Service Account** (`googleApi`) para Google Sheets y Google Calendar, así como **OpenAI** para el agente conversacional.
2. **Variables e IDs propios:** Reemplaza los marcadores de plantilla (`TU_SHEETS_ID_DENTAPLUS`, `TU_WORKFLOW_ID`, `TU_ERROR_WORKFLOW_ID`, `<REDACTED>`) por los identificadores y claves de tu entorno local o servidor.
3. **Evolution API:** Verifica que la URL y la `apikey` apunten a tu instancia activa de WhatsApp.
4. **Activación:** Guarda cada flujo importado y déjalo en estado `ACTIVE`.

## Seguridad y Sanitización

Todos los workflows publicados en este repositorio están sanitizados: no contienen claves API, tokens, credenciales reales, `pinData` ni datos personales de pacientes. Nunca subas archivos `.env` ni secretos reales al repositorio.
