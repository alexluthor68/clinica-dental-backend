'use strict';

const { normalizePhone } = require('../services/evolution.service');

const COLOMBIAN_PHONE_PATTERN = /^57\d{10}$/;

function extractText(body, message) {
  const textMessage =
    message.textMessage || body.textMessage || (body.data && body.data.textMessage);

  if (textMessage && typeof textMessage.text === 'string') {
    return textMessage.text;
  }

  if (typeof message.conversation === 'string') {
    return message.conversation;
  }

  if (message.extendedTextMessage && typeof message.extendedTextMessage.text === 'string') {
    return message.extendedTextMessage.text;
  }

  return '';
}

async function receiveWhatsappEvent(req, res, next) {
  try {
    const body = req.body || {};
    const event = body.event || null;
    const instance = body.instance || null;
    const data = body.data || {};
    const key = data.key || {};
    const message = data.message || {};
    const remoteJid = key.remoteJid || data.remoteJid || '';

    if (event && event !== 'messages.upsert') {
      return res.status(200).json({
        success: true,
        ignored: true,
        reason: `Evento no soportado: ${event}`
      });
    }

    if (key.fromMe === true) {
      return res.status(200).json({
        success: true,
        ignored: true,
        reason: 'Mensaje saliente ignorado'
      });
    }

    if (!remoteJid || String(remoteJid).endsWith('@g.us')) {
      return res.status(200).json({
        success: true,
        ignored: true,
        reason: 'Origen sin número individual de WhatsApp'
      });
    }

    const rawPhone = String(remoteJid).split('@')[0].split(':')[0].replace(/\D/g, '');
    const phone = normalizePhone(rawPhone);

    if (!COLOMBIAN_PHONE_PATTERN.test(phone)) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_PHONE',
          message: 'El número entrante no se pudo normalizar con el prefijo 57'
        }
      });
    }

    const text = extractText(body, message);

    return res.status(200).json({
      success: true,
      data: {
        event,
        instance,
        message_id: key.id || data.id || null,
        patient_name: data.pushName || null,
        patient_phone: phone,
        text,
        has_text_message: Boolean(message.textMessage || body.textMessage),
        received_at: new Date().toISOString()
      }
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  receiveWhatsappEvent
};
