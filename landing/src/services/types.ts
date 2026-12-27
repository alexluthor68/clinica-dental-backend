export type BookingAction = 'create' | 'cancel' | 'reschedule' | 'availability'

export type BookingStatus = 'confirmed' | 'conflict' | 'blocked' | 'cancelled' | 'error'

export interface BookingRequest {
  action: BookingAction
  clinicName: string
  patientName: string
  patientPhone: string
  patientEmail?: string
  fechaNacimiento?: string
  service: string
  preferredDate: string
  preferredTime: string
  professional: string
  notes?: string
  rescheduleFromFolio?: string
  googleEventId?: string
  source: string
}

export interface BookingResult {
  ok: boolean
  action: BookingAction
  folio?: string
  status?: BookingStatus
  message: string
  suggestedDates?: string[]
  appointment?: {
    folio: string
    patientName: string
    patientPhone: string
    service: string
    date: string
    time: string
    professional: string
    status: 'confirmed' | 'cancelled'
    createdAt: string
  }
  errorCode?: string
}
