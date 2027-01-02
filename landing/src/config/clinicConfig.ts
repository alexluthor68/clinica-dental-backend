export type PresetKey = 'dentaplus' | 'healthyteeth' | 'barbervip'

export interface ServiceItem {
  name: string
  description: string
  durationMin: number
  priceFrom?: string
}

export interface Professional {
  name: string
  role: string
}

export interface ScheduleConfig {
  timezone: string
  businessDays: number[] // 0=Sun ... 6=Sat
  openTime: string // HH:mm
  closeTime: string // HH:mm
  slotMinutes: number
  closedDates: string[] // YYYY-MM-DD (festivos locales)
  closedNotice: string
}

export interface PricingPlan {
  name: string
  monthlyCop: number
  setupCop: number
  features: string[]
  highlighted?: boolean
  ctaLabel: string
}

export interface PricingConfig {
  currency: 'COP'
  pilotDays: number
  plans: PricingPlan[]
  notes: string[]
}

export interface WebhookConfig {
  n8nBookingUrl: string
  requestTimeoutMs: number
  sourceTag: string
  token: string
}

export interface ThemeConfig {
  primaryColor: string
  secondaryColor: string
  accentColor: string
  logoUrl: string
  heroImageUrl: string
}

export interface ClinicConfig {
  presetKey: PresetKey
  brandName: string
  nicheLabel: string
  tagline: string
  city: string
  address: string
  whatsappNumber: string
  email: string
  sheetsId: string
  theme: ThemeConfig
  webhook: WebhookConfig
  services: ServiceItem[]
  schedule: ScheduleConfig
  professionals: Professional[]
  pricing: PricingConfig
}

const basePricing: PricingConfig = {
  currency: 'COP',
  pilotDays: 14,
  plans: [
    {
      name: 'Plan Inicial / Solo Agenda',
      monthlyCop: 130000,
      setupCop: 390000,
      ctaLabel: 'Empezar con Plan Inicial',
      features: [
        'Webhook de reserva desde la landing (02 - [SHARED])',
        'Agente básico de agenda: consulta disponibilidad y guarda en Sheets/Calendar',
        'Confirmación básica por WhatsApp',
        'Registro centralizado en Google Sheets',
        'Soporte por WhatsApp en horario laboral',
      ],
    },
    {
      name: 'Plan Completo DentaPlus',
      monthlyCop: 190000,
      setupCop: 690000,
      highlighted: true,
      ctaLabel: 'Elegir Plan Completo',
      features: [
        'Paquete completo clonado por ONBOARDING (6 workflows)',
        'Webhook de reservas desde la landing (02 - [SHARED])',
        'Cierre/limpieza diaria automática de citas (03 - [SHARED])',
        'Recordatorios automáticos y seguimiento por WhatsApp',
        'Agenda en Sheets/Calendar con operación multi-tenant',
        'Onboarding y acompañamiento prioritario',
      ],
    },
  ],
  notes: [
    'Precios en COP. No incluye impuestos aplicables.',
    'Implementación pago único: Plan Inicial $390.000 COP · Plan Completo $690.000 COP.',
    'Mensualidad: Plan Inicial $130.000 COP/mes · Plan Completo $190.000 COP/mes.',
    'Piloto de 14 días para validar con tu operación real. Sin permanencia.',
  ],
}

export const defaultClinicConfig: ClinicConfig = {
  presetKey: 'dentaplus',
  brandName: 'DentaPlus',
  nicheLabel: 'Clínica dental',
  tagline: 'Agenda inteligente que llena tu consultorio, no tu WhatsApp.',
  city: 'Piedecuesta, Santander',
  address: 'Clínica Demo, Centro',
  whatsappNumber: '573138084360',
  email: 'contacto@dentaplus.co',
  sheetsId: '',
  theme: {
    primaryColor: '#0F766E',
    secondaryColor: '#134E4A',
    accentColor: '#F59E0B',
    logoUrl: '',
    heroImageUrl:
      'https://images.unsplash.com/photo-1629909613654-28e377c37b09?auto=format&fit=crop&w=1600&q=80',
  },
  webhook: {
    n8nBookingUrl: '',
    requestTimeoutMs: 25000,
    sourceTag: 'landing-dentaplus',
    token: '',
  },
  services: [
    { name: 'Valoración general', description: 'Diagnóstico inicial y plan de tratamiento.', durationMin: 30, priceFrom: '$60.000' },
    { name: 'Limpieza dental', description: 'Profilaxis profesional y pulido.', durationMin: 45, priceFrom: '$90.000' },
    { name: 'Blanqueamiento', description: 'Blanqueamiento seguro supervisado.', durationMin: 60, priceFrom: '$350.000' },
    { name: 'Ortodoncia', description: 'Control y ajuste de brackets o alineadores.', durationMin: 30, priceFrom: '$120.000' },
    { name: 'Urgencias', description: 'Atención prioritaria por dolor o trauma.', durationMin: 30, priceFrom: '$80.000' },
  ],
  schedule: {
    timezone: 'America/Bogota',
    businessDays: [1, 2, 3, 4, 5, 6], // Lun-Sáb
    openTime: '08:00',
    closeTime: '17:00',
    slotMinutes: 30,
    closedDates: ['2026-01-01', '2026-05-01', '2026-07-20', '2026-12-25'],
    closedNotice: 'No atendemos domingos ni festivos. Si eliges uno, te propondremos el siguiente día hábil.',
  },
  professionals: [
    { name: 'Dra. Laura Méndez', role: 'Odontóloga general' },
    { name: 'Dr. Carlos Ríos', role: 'Ortodoncista' },
    { name: 'Sin preferencia', role: 'Primer profesional disponible' },
  ],
  pricing: basePricing,
}

export const healthyTeethConfig: ClinicConfig = {
  ...defaultClinicConfig,
  presetKey: 'healthyteeth',
  brandName: 'Healthy Teeth',
  nicheLabel: 'Clínica dental familiar',
  tagline: 'Sonrisas sanas, citas sin enredos.',
  city: 'Tunja, Boyacá',
  address: 'Cra. 10 # 19-45, Tunja',
  whatsappNumber: '573109876543',
  email: 'hola@healthyteeth.co',
  theme: {
    primaryColor: '#2563EB',
    secondaryColor: '#1E3A8A',
    accentColor: '#22C55E',
    logoUrl: '',
    heroImageUrl:
      'https://images.unsplash.com/photo-1606811841689-23dfddce3e95?auto=format&fit=crop&w=1600&q=80',
  },
  webhook: {
    n8nBookingUrl: '',
    requestTimeoutMs: 25000,
    sourceTag: 'landing-healthyteeth',
    token: '',
  },
  services: [
    { name: 'Valoración infantil', description: 'Primera visita amigable para niños.', durationMin: 30, priceFrom: '$55.000' },
    { name: 'Limpieza profunda', description: 'Higiene completa y control de placa.', durationMin: 45, priceFrom: '$95.000' },
    { name: 'Diseño de sonrisa', description: 'Valoración estética personalizada.', durationMin: 45, priceFrom: '$120.000' },
    { name: 'Endodoncia', description: 'Tratamiento de conducto con especialista.', durationMin: 60, priceFrom: '$280.000' },
  ],
  professionals: [
    { name: 'Dra. Paula Suárez', role: 'Odontopediatra' },
    { name: 'Dr. Andrés Mora', role: 'Endodoncista' },
    { name: 'Sin preferencia', role: 'Primer profesional disponible' },
  ],
}

export const barberVipConfig: ClinicConfig = {
  ...defaultClinicConfig,
  presetKey: 'barbervip',
  brandName: 'Barber VIP',
  nicheLabel: 'Barbería / agenda de turnos',
  tagline: 'Tu silla llena, tu agenda bajo control.',
  city: 'Bogotá, D.C.',
  address: 'Av. Caracas # 45-10, Bogotá',
  whatsappNumber: '573205551122',
  email: 'turnos@barbervip.co',
  theme: {
    primaryColor: '#B45309',
    secondaryColor: '#1C1917',
    accentColor: '#F59E0B',
    logoUrl: '',
    heroImageUrl:
      'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=1600&q=80',
  },
  webhook: {
    n8nBookingUrl: '',
    requestTimeoutMs: 25000,
    sourceTag: 'landing-barbervip',
    token: '',
  },
  services: [
    { name: 'Corte clásico', description: 'Corte + acabado con navaja.', durationMin: 30, priceFrom: '$35.000' },
    { name: 'Barba premium', description: 'Perfilado, toalla caliente y aceite.', durationMin: 30, priceFrom: '$25.000' },
    { name: 'Corte + barba', description: 'Paquete completo.', durationMin: 60, priceFrom: '$55.000' },
    { name: 'Color / diseño', description: 'Diseño o coloración personalizada.', durationMin: 60, priceFrom: '$80.000' },
  ],
  schedule: {
    timezone: 'America/Bogota',
    businessDays: [1, 2, 3, 4, 5, 6],
    openTime: '09:00',
    closeTime: '19:00',
    slotMinutes: 30,
    closedDates: ['2026-01-01', '2026-12-25'],
    closedNotice: 'No atendemos domingos ni festivos. Te proponemos el siguiente día hábil.',
  },
  professionals: [
    { name: 'Mateo', role: 'Barbero senior' },
    { name: 'Juan', role: 'Barbero / colorista' },
    { name: 'Sin preferencia', role: 'Primer barbero disponible' },
  ],
}

export const PRESETS: Record<PresetKey, ClinicConfig> = {
  dentaplus: defaultClinicConfig,
  healthyteeth: healthyTeethConfig,
  barbervip: barberVipConfig,
}

export function resolvePresetKey(value: string | undefined): PresetKey {
  const v = (value || '').toLowerCase().trim()
  if (v === 'healthyteeth' || v === 'healthy-teeth') return 'healthyteeth'
  if (v === 'barbervip' || v === 'barber-vip') return 'barbervip'
  return 'dentaplus'
}

export type BookingMode = 'demo' | 'webhook'

export function getBookingMode(): BookingMode {
  const mode = (import.meta.env.VITE_BOOKING_MODE ?? '').trim().toLowerCase()
  if (mode === 'webhook' || mode === 'real') return 'webhook'
  if (mode === 'demo') return 'demo'
  const legacy = (import.meta.env.VITE_DEMO_MODE ?? '').trim().toLowerCase()
  if (legacy === 'false' || legacy === '0' || legacy === 'no') return 'webhook'
  return 'demo'
}

export function getActiveConfig(): ClinicConfig {
  const preset = PRESETS[resolvePresetKey(import.meta.env.VITE_CLINIC_PRESET)]
  const env = import.meta.env
  const webhookUrl = (env.VITE_BOOKING_WEBHOOK_URL || env.VITE_N8N_WEBHOOK_URL || '').trim() || preset.webhook.n8nBookingUrl
  const token = (env.VITE_BOOKING_WEBHOOK_TOKEN || '').trim()
  const sheetsId = (env.VITE_BOOKING_SHEETS_ID || '').trim() || preset.sheetsId
  const timeout = Number(env.VITE_BOOKING_TIMEOUT_MS)
  return {
    ...preset,
    sheetsId,
    webhook: {
      ...preset.webhook,
      n8nBookingUrl: webhookUrl,
      token,
      requestTimeoutMs: Number.isFinite(timeout) && timeout > 0 ? timeout : preset.webhook.requestTimeoutMs,
    },
  }
}

export function isWebhookConfigured(config: ClinicConfig): boolean {
  return Boolean(config.webhook.n8nBookingUrl.trim())
}

export function isDemoMode(config: ClinicConfig): boolean {
  if (getBookingMode() === 'demo') return true
  return !isWebhookConfigured(config)
}

export function formatCop(value: number): string {
  return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(value)
}

export function digitsOnlyPhone(phone: string): string {
  return phone.replace(/\D/g, '')
}

export function whatsappLink(phone: string, text?: string): string {
  const base = `https://wa.me/${digitsOnlyPhone(phone)}`
  if (!text) return base
  return `${base}?text=${encodeURIComponent(text)}`
}
