'use strict';

const n8nService = require('../services/n8n.service');

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

async function getAvailability(req, res, next) {
  try {
    const { date, specialist } = req.query;

    if (!date || !DATE_PATTERN.test(String(date))) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'El parámetro date es obligatorio y debe tener formato YYYY-MM-DD',
          fields: ['date']
        }
      });
    }

    if (!specialist || String(specialist).trim() === '') {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'El parámetro specialist es obligatorio',
          fields: ['specialist']
        }
      });
    }

    const availability = await n8nService.getAvailability({
      date: String(date),
      specialist: String(specialist).trim()
    });

    return res.status(200).json({
      success: true,
      data: availability
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getAvailability
};
