'use strict';

const env = require('../config/env');

function normalizePhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');

  if (!digits) {
    return '';
  }

  if (digits.startsWith('57') && digits.length >= 12) {
    return digits;
  }

  return `57${digits.replace(/^0+/, '')}`;
}

async function sendTextMessage(phone, text) {
  if (!env.evolution.apiUrl || !env.evolution.apiKey || !env.evolution.instance) {
    const error = new Error(
      'Evolution API no está configurada: defina EVOLUTION_API_URL, EVOLUTION_API_KEY y EVOLUTION_INSTANCE'
    );
    error.status = 503;
    throw error;
  }

  if (!text) {
    throw new Error('El texto del mensaje es obligatorio');
  }

  const url = `${env.evolution.apiUrl.replace(/\/$/, '')}/message/sendText/${encodeURIComponent(
    env.evolution.instance
  )}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: env.evolution.apiKey
    },
    body: JSON.stringify({
      number: normalizePhone(phone),
      textMessage: { text }
    })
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
    const error = new Error(`Evolution API respondió con estado ${response.status}`);
    error.status = 502;
    error.details = data;
    throw error;
  }

  return data;
}

module.exports = {
  normalizePhone,
  sendTextMessage
};
