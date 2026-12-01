'use strict';

const { Router } = require('express');
const { getAvailability } = require('../controllers/availability.controller');

const router = Router();

router.get('/', getAvailability);

module.exports = router;
