'use strict';

const env = require('../config/env');

function buildUrl(sheetsId, suffix) {
  if (!env.googleSheets.apiUrl) {
    const error = new Error(
      'Google Sheets no está configurado: defina GOOGLE_SHEETS_API_URL'
    );
    error.status = 503;
    throw error;
  }

  return `${env.googleSheets.apiUrl.replace(/\/$/, '')}/${encodeURIComponent(
    sheetsId
  )}${suffix}`;
}

function withApiKey(url) {
  if (!env.googleSheets.apiKey) {
    const error = new Error(
      'Google Sheets no está configurado: defina GOOGLE_SHEETS_API_KEY'
    );
    error.status = 503;
    throw error;
  }

  const parsed = new URL(url);
  parsed.searchParams.set('key', env.googleSheets.apiKey);
  return parsed.toString();
}

async function requestJson(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });

  const rawBody = await response.text();
  let data = null;

  if (rawBody) {
    try {
      data = JSON.parse(rawBody);
    } catch {
      data = rawBody;
    }
  }

  if (!response.ok) {
    const error = new Error(`Google Sheets respondió con estado ${response.status}`);
    error.status = 502;
    error.details = data;
    throw error;
  }

  return data;
}

async function getValues(sheetsId, range) {
  const suffix = `/values/${encodeURIComponent(range)}`;
  return requestJson(withApiKey(buildUrl(sheetsId, suffix)));
}

async function appendAppointment(sheetsId, appointment) {
  const range = `${env.googleSheets.controlSheet}!A:H`;
  const suffix = `/values/${encodeURIComponent(range)}:append?valueInputOption=RAW`;
  const values = [
    [
      appointment.appointment_date,
      appointment.appointment_time,
      appointment.patient_name,
      appointment.patient_phone,
      appointment.service,
      appointment.clinic_id,
      appointment.status || 'pendiente',
      new Date().toISOString()
    ]
  ];

  return requestJson(withApiKey(buildUrl(sheetsId, suffix)), {
    method: 'POST',
    body: JSON.stringify({ values })
  });
}

module.exports = {
  getValues,
  appendAppointment
};
