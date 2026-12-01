'use strict';

const { Router } = require('express');
const { receiveWhatsappEvent } = require('../controllers/webhook.controller');

const router = Router();

router.post('/', receiveWhatsappEvent);

module.exports = router;
