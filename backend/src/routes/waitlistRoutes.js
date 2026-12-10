const express = require('express');
const { rateLimit } = require('../middleware/rateLimit');
const { joinWaitlist } = require('../controllers/waitlistController');

// Public — the website calls this before anyone has an app account.
const router = express.Router();

const waitlistLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 10, keyPrefix: 'waitlist' });

router.post('/', waitlistLimiter, joinWaitlist);

module.exports = router;
