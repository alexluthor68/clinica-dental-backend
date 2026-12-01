'use strict';

const { Router } = require('express');
const appointmentRoutes = require('./appointment.routes');
const availabilityRoutes = require('./availability.routes');
const webhookRoutes = require('./webhook.routes');

const router = Router();

router.use('/appointments', appointmentRoutes);
router.use('/availability', availabilityRoutes);
router.use('/webhook/whatsapp', webhookRoutes);

module.exports = router;
