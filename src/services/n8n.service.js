'use strict';

const env = require('../config/env');

function buildUrl(webhookPath) {
  if (!env.n8n.baseUrl || !webhookPath) {
    const error = new Error(
      'n8n no está configurado: defina N8N_BASE_URL y el webhook requerido en el .env'
    );
    error.status = 503;
    throw error;
  }

  if (/^https?:\/\//i.test(webhookPath)) {
    return webhookPath;
  }

  return new URL(webhookPath, env.n8n.baseUrl).toString();
}

async function postToWebhook(webhookPath, payload) {
  const url = buildUrl(webhookPath);
  const headers = { 'Content-Type': 'application/json' };

  if (env.n8n.apiKey) {
    headers['X-N8N-API-KEY'] = env.n8n.apiKey;
  }

  const response = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload)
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
    const error = new Error(`n8n respondió con estado ${response.status}`);
    error.status = 502;
    error.details = data;
    throw error;
  }

  return data;
}

async function saveAppointment(appointment) {
  return postToWebhook(env.n8n.saveAppointmentWebhook, appointment);
}

async function getAvailability({ date, specialist }) {
  return postToWebhook(env.n8n.availabilityWebhook, { date, specialist });
}

module.exports = {
  saveAppointment,
  getAvailability
};
