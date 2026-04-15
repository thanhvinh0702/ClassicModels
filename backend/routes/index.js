const express = require('express');

const router = express.Router();

router.use('/customers', require('./customers'));
router.use('/products', require('./products'));
router.use('/search', require('./search'));
router.use('/reports', require('./reports'));

module.exports = router;
