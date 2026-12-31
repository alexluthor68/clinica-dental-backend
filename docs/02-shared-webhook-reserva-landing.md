# 02 - [SHARED] DentaPlus - Webhook Reserva Landing

Workflow puente en **n8n** expuesto mediante webhook `POST` para recibir reservas desde la landing de DentaPlus, normalizar/validar el payload e invocar `01 - [SHARED] DentaPlus - Guardar Cita`. Exportación publicada y sanitizada en `workflows/02-shared-webhook-reserva-landing.json`.

## Flujo publicado (conexiones verificadas)

```text
Webhook (POST, responseMode: responseNode)
  └─> Normalizar Payload (Code)
        └─> If (Normalizar Payload.ok == "true")
              ├─ true  -> Call '01 - [SHARED] DentaPlus - Guardar Cita' -> Respuesta Confirmada -> éxito
              └─ false -> Bloqueado -> bloqueado/datos inválidos
```

- `If` (rama `main[0]`, condición verdadera): conecta a `Call '01 - [SHARED] DentaPlus - Guardar Cita'`.
- `If` (rama `main[1]`, condición falsa): conecta a `Bloqueado`.
- `Call '01 - [SHARED] DentaPlus - Guardar Cita'` → `Respuesta Confirmada` → `éxito`.
- `Bloqueado` → `bloqueado/datos inválidos`.

## Nodos (8)

1. **`Webhook`** (`n8n-nodes-base.webhook`, v2.1): `POST`, `path`/`webhookId` sanitizados (`<REDACTED>`), `responseMode: "responseNode"`, `allowedOrigins: "*"`.
2. **`Normalizar Payload`** (`n8n-nodes-base.code`, v2): parsea `query` JSON de forma segura (`try/catch`, acepta string u objeto), lee `body`/raíz y normaliza campos planos para `01`: `sheets_id`, `canal` (`web`/`whatsapp`), `patient_name`, `patient_phone` (dígitos; antepone `57` si son 10), `patient_email`, `fecha_nacimiento`, `service`, `appointment_date` (`YYYY-MM-DD`), `appointment_time`, `status` (`Confirmada` o `blocked`), `status_cita`/`estado` (`Confirmada`), `notes` (`Odontólogo: ...`), `google_event_id`, `folio` preliminar (`DP-...`). Valida formato de fecha y bloquea domingo (`UTC day 0`) o festivos fijos CO (`01-01, 05-01, 07-20, 08-07, 12-08, 12-25`) con `ok:false`, `status:"blocked"`, `reason`.
3. **`If`** (`n8n-nodes-base.if`, v2.3, `looseTypeValidation: true`): evalúa `{{ $('Normalizar Payload').first().json.ok }}` equals `"true"`.
4. **`Call '01 - [SHARED] DentaPlus - Guardar Cita'`** (`n8n-nodes-base.executeWorkflow`, v1.3): invoca el sub-workflow compartido (`workflowId`/`cachedResultUrl` sanitizados); `workflowInputs` en modo defineBelow (vacío) con `convertFieldsToString: true`.
5. **`Respuesta Confirmada`** (`n8n-nodes-base.set`, v3.4): arma la respuesta plana de éxito con 4 campos evaluados: `ok` (`true`), `folio` (`$json.folio || Normalizar Payload.folio`), `message` (`$json.message || Normalizar Payload.message || 'Cita confirmada.'`), `status` (`confirmed`).
6. **`éxito`** (`n8n-nodes-base.respondToWebhook`, v1.5): `respondWith: "firstIncomingItem"` (First Incoming Item), devuelve el objeto plano de `Respuesta Confirmada` sin expresiones literales.
7. **`Bloqueado`** (`n8n-nodes-base.set`, v3.4): arma la respuesta plana de bloqueo con 4 campos evaluados: `ok` (`false`), `folio` (`null`), `status` (`blocked`), `message` (`Normalizar Payload.reason || 'Reserva no permitida.'`).
8. **`bloqueado/datos inválidos`** (`n8n-nodes-base.respondToWebhook`, v1.5): `respondWith: "firstIncomingItem"` (First Incoming Item), devuelve el objeto plano de `Bloqueado`.

## Contrato de respuesta (consumido por `landing/`)

Ambas ramas devuelven los mismos 4 campos planos (ya evaluados por el nodo `Set` previo):

- Éxito: `{ "ok": true, "folio": "<ID real de Citas o preliminar>", "status": "confirmed", "message": "..." }`
- Bloqueado/invalidado: `{ "ok": false, "folio": null, "status": "blocked", "message": "..." }`

La landing (`VITE_BOOKING_MODE=webhook`) normaliza `ok/success`, `folio/cita_id`, `status` y `message`; acepta objeto directo, array de 1 elemento (`[{ ... }]`) o JSON/texto plano, y con HTTP `ok` y `ok !== false` muestra en la UI `message`, `folio` y `status` reales (el mensaje genérico queda solo para errores de red/`catch`). Ante conflicto/bloqueo muestra mensaje claro y mantiene fallback a demo local cuando el webhook no está configurado.

## Seguridad / saneamiento verificado

- Sin secretos: no hay API keys, JWT, Bearer tokens, `X-N8N-API-KEY`, claves privadas ni URLs de credenciales.
- Sin IDs reales de Sheets: no hay `spreadsheets/d/...` ni literales `sheets_id` hardcodeados; `sheets_id` se recibe del payload (`tenantId/sheets_id`).
- Sanitizados en el JSON: `Webhook.path`, `Webhook.webhookId`, `workflowId`/`cachedResultUrl`, `id`, `versionId`, `meta.instanceId`, `tags[].id` (`<REDACTED>`).
- Antes de producción: restringir `allowedOrigins` al dominio HTTPS de la landing, validar `x-webhook-token`/idempotencia en el borde o en n8n, aplicar lista blanca de `sheets_id`, y no exponer secretos en `VITE_*`.
