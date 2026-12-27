/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_BOOKING_MODE?: string
  readonly VITE_BOOKING_WEBHOOK_URL?: string
  readonly VITE_BOOKING_WEBHOOK_TOKEN?: string
  readonly VITE_BOOKING_SHEETS_ID?: string
  readonly VITE_BOOKING_TIMEOUT_MS?: string
  readonly VITE_N8N_WEBHOOK_URL?: string
  readonly VITE_CLINIC_PRESET?: string
  readonly VITE_DEMO_MODE?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
