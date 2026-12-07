const express = require('express');
const { billingLimiter } = require('../middleware/rateLimit');
const { getPresale, createPresaleOrder, verifyPresale } = require('../controllers/presaleController');

// Public — the website calls these before the buyer has an app account.
const router = express.Router();

router.get('/', getPresale);
router.post('/order', billingLimiter, createPresaleOrder);
router.post('/verify', billingLimiter, verifyPresale);

module.exports = router;
