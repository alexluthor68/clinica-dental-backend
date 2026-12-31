# 03 - [SHARED] DentaPlus - Cierre y Limpieza de Citas

Workflow compartido (`Compartido DentaPlus`) para **Paquete Cl?nica DentalPlus**. Cierra autom?ticamente citas vencidas en Google Sheets (`Citas`) para uno o varios tenants.

## Ubicaci?n l?gica
- Carpeta/paquete: **Paquete Cl?nica DentalPlus**.
- Tipo: **SHARED** (multi-tenant). **No se clona por tenant** salvo regla especial de operaci?n; se ejecuta centralizado y recorre los `sheets_id` configurados.

## Disparadores
- `Schedule Trigger` diario a las **00:15** (`America/Bogota`).
- `Manual Trigger` para ejecuci?n manual.
- `Execute Workflow Trigger` (sub-workflow) para pasar `sheets_id`/`sheets_ids` (string, CSV o array).

## Entrada multi-tenant
`Preparar Sheets IDs` normaliza uno o varios IDs desde:
1. Entrada del trigger/sub-workflow: `sheets_ids`, `sheetsIds`, `sheets_id` o `sheetsId` (acepta CSV/`;`/saltos de l?nea o array).
2. Variable de entorno `DENTAPLUS_SHEETS_IDS` (CSV) como fallback.

Ejemplo (pruebas, no hardcodeado en el JSON): configurar `DENTAPLUS_SHEETS_IDS` con el ID del spreadsheet `Healthy teeth - Control Citas DentaPlus`.

## Flujo
1. **Preparar Sheets IDs**: normaliza/deduplica IDs; falla con error claro si no hay configuraci?n.
2. **Leer Citas** (Google Sheets, `Citas`, por cada `sheets_id`): `Retry On Fail` 3 intentos, 3000 ms.
3. **Inyectar sheets_id**: garantiza que cada fila lleve `sheets_id`.
4. **Filtrar Citas Vencidas** (Code): usa hora actual en `America/Bogota` y marca solo filas vencidas cuyo estado sea `Confirmada` o `Confirmed`. **Nunca** sobrescribe `Cancelada`, `Reagendada` ni `Completada`. (C?digo exacto requerido por operaci?n).
5. **Hay cita vencida?**: evita updates vac?os.
6. **Marcar Completada** (Google Sheets Update, match por `ID`/folio): actualiza `Estado` a `Completada` y `Fecha_cierre` (si existe). `Retry On Fail` 3 intentos, 3000 ms, `On Error: Continue (using error output)`.
7. **Resumen Cierre**: consolida `cerradas`, `errores` y conteo `por_sheets_id`.

## Regla de negocio importante
- El cierre autom?tico solo aplica a citas vencidas en estado `Confirmada/Confirmed`.
- `Cancelada` y `Reagendada` **requieren acci?n expl?cita** (agente/webhook/operaci?n manual) y nunca son sobrescritas por este flujo.
- `Completada` no se vuelve a procesar.

## Requisitos al importar
- Credencial Google Service Account (`googleApi`) en ambos nodos de Sheets.
- Definir `DENTAPLUS_SHEETS_IDS` en el entorno de n8n (CSV de `sheets_id`) o pasar `sheets_ids` al ejecutar.
- Reemplazar `<REDACTED>` de `errorWorkflow` si se desea enlazar `99 - [OPS] DentaPlus - Alertas de Error`.
- Revisar antes de activar; el JSON exportado viene con `"active": false`.

## Seguridad
- Sin secretos, tokens, credential IDs reales ni IDs de hojas reales. Placeholders: `<REDACTED>`.
- Export sincronizado/sanitizado tras ajuste multi-trigger en `Preparar Sheets IDs` (lee entradas de Manual/Sub-workflow/Schedule y `DENTAPLUS_SHEETS_IDS`): sin `pinData`, sin `instanceId/versionId`, `active:false`, credenciales redactadas.
