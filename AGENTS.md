# AGENTS.md — DentaPlus (`clinica-dental-backend`)

Este archivo define las reglas operativas obligatorias para agentes y desarrolladores que trabajen en este repositorio. `spec.md` es la fuente de verdad técnica (Spec-Driven Development); `workflows/` contiene las exportaciones versionables de n8n.

## 1. Entorno y arquitectura multi-tenant n8n

- Instancia local de n8n en Docker: `http://localhost:5678`.
- Modelo multi-tenant: un flujo `Compartido DentaPlus` atiende a todas las clínicas; los flujos `Plantilla DentaPlus` se clonan por clínica durante el onboarding.

### Prefijos y etiquetas oficiales

| Prefijo | Etiqueta oficial | Uso |
| --- | --- | --- |
| `00 - [CORE]` | `Ops Agencia` | Motor de onboarding automático. No se clona por clínica. |
| `01-03 - [SHARED]` | `Compartido DentaPlus` | Flujos centrales multi-clnica: `Guardar Cita` (`01`), `Webhook Reserva Landing` (`02`) y `Cierre y Limpieza de Citas` (`03`, diario 00:15 America/Bogota, `DENTAPLUS_SHEETS_IDS` multi-tenant en Docker; lectura tolerante de triggers; respeta citas futuras y `Cancelada`/`Reagendada`). No se clonan.
| `10-11 - [TOOL]/[AGENT]` | `Plantilla DentaPlus` | Herramientas y Agente Recepcionista clonables por clínica (`10` tools, `11` agente). |
| `20-22 - [CRON]` | `Plantilla DentaPlus` | Recordatorios automáticos (`20`), recordatorio de asistencia (`21`) y limpieza/cierre de citas (`22`). |
| `99 - [OPS]` | `Plantilla DentaPlus` | Manejo y alertas de errores. |

Todo workflow nuevo debe respetar este prefijo y esta etiqueta. No mezclar flujos compartidos con plantillas clonables.

## 2. Esquema oficial Google Sheets (`CONTROL CITAS DENTISTA`)

### Pestaña `Pacientes`

`ID`, `Nombre`, `Telfono`, `Email`, `Fecha_nacimiento`, `Notas`, `Fecha_registro`.

### Pestaña `Citas` (13 columnas, en este orden)

1. `ID`
2. `Event_ID_Google`
3. `Paciente_Nombre`
4. `Paciente_Telfono`
5. `Fecha_Cita`
6. `Hora_Cita`
7. `Tipo_Cita`
8. `Estado`
9. `Notas`
10. `Recordatorio_24h`
11. `Recordatorio_12h`
12. `Recordatorio_1h`
13. `Fecha_creacion`

`Recordatorio_24h`, `Recordatorio_12h` y `Recordatorio_1h` se inicializan siempre como booleano `false`. Cualquier cambio de columnas requiere actualizar `spec.md` antes de modificar los workflows.

## 3. Manipulación de workflows y seguridad Git

- Usar scripts de **Python 3** para inspeccionar, limpiar o modificar archivos JSON de n8n. No volcar JSON completos en el contexto; imprimir solo resúmenes, claves, rutas y hallazgos relevantes.
- Antes de guardar o hacer `git commit` de cualquier archivo en `workflows/`, sanitizar automáticamente:
  - API Keys y tokens JWT, incluido `X-N8N-API-KEY`.
  - Contraseñas y secretos de credenciales.
  - IDs sensibles en texto plano (credential IDs, `sheets_id`, IDs de instancia, IDs de clínica, webhooks con tokens, etc.).
  - Reemplazos obligatorios: `{{ $env.N8N_API_KEY }}` para credenciales de n8n y `<REDACTED>` para el resto de valores sensibles.
- **Nunca commitear `.env`**. Solo `.env.example` puede versionarse, sin valores reales.
- Verificar con un script de Python 3 que no queden secretos antes de confirmar los cambios.

## 4. Flujo Spec-Driven Development

1. Leer/actualizar `spec.md` antes de cambiar comportamiento.
2. Exportar el workflow desde n8n local a `workflows/<prefijo>-<slug>.json`.
3. Sanitizar el JSON con Python 3.
4. Validar el archivo (`json.load`, nodos y conexiones presentes, sin secretos).
5. Commitear solo los archivos intencionados; `.env` queda excluido por `.gitignore`.
