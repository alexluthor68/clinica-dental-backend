# 11 - [AGENT] DentaPlus - Agente Recepcionista

Asistente virtual receptora (**Jana**) para **Clínica DentaPlus** integrada con WhatsApp mediante **Evolution API**, **n8n**, **Google Sheets**, **Google Calendar** (vía sub-workflow) y **OpenAI** (`gpt-4o-mini` y Whisper).

## Arquitectura del Flujo

1. **Recepción y deduplicación**
   - `Webhook Evolution API`: escucha eventos `POST` (`messages.upsert`).
   - `Deduplicar Mensaje`: evita reprocesar entregas duplicadas del mismo `message.key.id` en una ventana de 60 segundos usando `$getWorkflowStaticData('global')`.
2. **Carga de configuración y contexto del paciente**
   - `Leer DB Agentes`: lee parámetros generales de configuración de la clínica.
   - `Buscar Nombre Cliente`: consulta la hoja `Pacientes` para verificar si el contacto ya existe.
   - `Config Clinica`: consolida datos de la clínica, horarios, servicios, odontólogos, identificadores de hojas/calendario y estado del paciente (`paciente_nombre`, `paciente_es_conocido`).
   - `Solo Chats Privados`: filtra únicamente chats individuales (`remoteJid` sin `@g.us`, `fromMe` en `false` y `messageType` no vacío).
3. **Ruteo por tipo de mensaje y pipeline de audio**
   - `Tipo de Mensaje`: bifurca entre texto (`conversation` / `extendedTextMessage`) y notas de voz (`audioMessage`).
   - Rama de audio: `Obtener Media en Base64` -> `Convert to File` (`sourceProperty: "base64"`, `audio.mp3`, `audio/mpeg`) -> `Transcribir con Whisper` (`language: "es"`).
4. **Preparación, guardrails y armado del prompt**
   - `Preparar Datos`: unifica `chatInput`, calcula `fechaActual` (`America/Bogota`) y `calendarioDias` (próximos 14 días), y normaliza cadenas de exactamente 10 dígitos separadas por comas, espacios, guiones o puntos (útil cuando Whisper transcribe números deletreados con comas).
   - `Guardrails1`: valida la entrada del usuario (`OpenAI Chat Model`).
   - `Preparar Sistema`: genera dinámicamente `systemMessage` con reglas de negocio, validación de identidad/teléfono, control de estados de citas e instrucciones específicas para audio cuando el número de 10 dígitos no queda claro o viene incompleto (solicitando escribirlo en texto).
5. **Agente conversacional y herramientas**
   - `Recepcionista Virtual`: agente con memoria de ventana (`Simple Memory`, 8 mensajes) y modelos OpenAI conectadas a:
     - **Google Sheets tools:** `Buscar Cliente`, `Registrar Cliente`, `Buscar Cita`, `Buscar Cita por Nombre`, `Actualizar Estado Cita`.
     - **Sub-workflows de Calendar:** `Ver Disponibilidad Calendar`, `Crear Cita Calendar`, `Actualizar Cita Calendar`, `Eliminar Cita Calendar` (`10 - [TOOL] DentaPlus - Calendar Operations`).
     - **Sub-workflow de persistencia de cita:** `Guardar Cita` (`01 - [SHARED] DentaPlus - Guardar Cita`).
     - **Escalamiento:** `Escalar a Humano` (envío de correo por Gmail).
6. **Validación de salida y envío a WhatsApp**
   - `Guardrails`: revisa la respuesta generada por el agente (`OpenAI GPT-4o-mini`).
   - `Validar Config`: comprueba que existan `whatsapp_instance` y `clinic_name`.
   - `Enviar texto`: envía el mensaje final por Evolution API al `caller_remoteJid`.

## Placeholders a Configurar al Importar

- `<TU_DB_AGENTES_SHEET_ID>` y `<TU_CLINICA_PACIENTES_SHEET_ID>`: IDs de las hojas de cálculo en Google Sheets.
- `<TU_GOOGLE_CALENDAR_ID>`: ID del calendario de la clínica.
- `<TU_CALENDAR_OPERATIONS_WORKFLOW_ID>` y `<TU_GUARDAR_CITA_WORKFLOW_ID>`: IDs de los workflows dependientes en n8n.
- `<TU_EVOLUTION_API_BASE_URL>`, `<TU_EVOLUTION_API_KEY>` y `<TU_WHATSAPP_INSTANCE>`: endpoint, clave de API y nombre de instancia de Evolution API.
- `<TU_CORREO_ESCALADO>`, `<TU_DIRECCION_CLINICA>`, `<TU_EMAIL_CONTACTO>` y `<TU_TELEFONO_EMERGENCIAS>`: datos de contacto y escalamiento.
- Credenciales de n8n (`googleSheetsOAuth2Api`, `openAiApi`, `gmailOAuth2`) e IDs internos (`webhookId`, `errorWorkflow`, `versionId`, `instanceId`, `id` del workflow).