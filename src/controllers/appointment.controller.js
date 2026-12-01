'use strict';

const n8nService = require('../services/n8n.service');
const { normalizePhone } = require('../services/evolution.service');

const REQUIRED_FIELDS = [
  'clinic_id',
  'sheets_id',
  'patient_name',
  'patient_phone',
  'service',
  'appointment_date',
  'appointment_time'
];

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const COLOMBIAN_PHONE_PATTERN = /^57\d{10}$/;

function isBlank(value) {
  return value === undefined || value === null || String(value).trim() === '';
}

function validatePayload(body) {
  const missing = REQUIRED_FIELDS.filter((field) => isBlank(body[field]));

  if (missing.length > 0) {
    return { message: 'Faltan campos obligatorios', fields: missing };
  }

  if (!DATE_PATTERN.test(body.appointment_date)) {
    return {
      message: 'appointment_date debe tener formato YYYY-MM-DD',
      fields: ['appointment_date']
    };
  }

  if (!TIME_PATTERN.test(body.appointment_time)) {
    return {
      message: 'appointment_time debe tener formato HH:mm',
      fields: ['appointment_time']
    };
  }

  const patientPhone = normalizePhone(body.patient_phone);

  if (!COLOMBIAN_PHONE_PATTERN.test(patientPhone)) {
    return {
      message: 'patient_phone debe ser un número colombiano válido de 10 dígitos',
      fields: ['patient_phone']
    };
  }

  return null;
}

async function createAppointment(req, res, next) {
  try {
    const body = req.body || {};
    const validationError = validatePayload(body);

    if (validationError) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: validationError.message,
          fields: validationError.fields
        }
      });
    }

    const appointment = {
      clinic_id: String(body.clinic_id).trim(),
      sheets_id: String(body.sheets_id).trim(),
      patient_name: String(body.patient_name).trim(),
      patient_phone: normalizePhone(body.patient_phone),
      service: String(body.service).trim(),
      appointment_date: body.appointment_date,
      appointment_time: body.appointment_time
    };

    const n8nResponse = await n8nService.saveAppointment(appointment);

    return res.status(201).json({
      success: true,
      message: 'Solicitud de cita despachada a n8n correctamente',
      data: {
        appointment,
        n8n: n8nResponse
      }
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  createAppointment
};
