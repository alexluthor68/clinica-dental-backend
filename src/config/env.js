'use strict';

const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env'), quiet: true });

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 3000,
  corsOrigin: process.env.CORS_ORIGIN || '*',
  n8n: {
    baseUrl: process.env.N8N_BASE_URL || '',
    saveAppointmentWebhook: process.env.N8N_SAVE_APPOINTMENT_WEBHOOK || '',
    availabilityWebhook: process.env.N8N_AVAILABILITY_WEBHOOK || '',
    apiKey: process.env.N8N_API_KEY || ''
  },
  googleSheets: {
    apiUrl:
      process.env.GOOGLE_SHEETS_API_URL ||
      'https://sheets.googleapis.com/v4/spreadsheets',
    apiKey: process.env.GOOGLE_SHEETS_API_KEY || '',
    controlSheet:
      process.env.GOOGLE_SHEETS_CONTROL_CITAS_SHEET || 'CONTROL CITAS DENTISTA'
  },
  evolution: {
    apiUrl: process.env.EVOLUTION_API_URL || '',
    apiKey: process.env.EVOLUTION_API_KEY || '',
    instance: process.env.EVOLUTION_INSTANCE || ''
  }
};

module.exports = env;
