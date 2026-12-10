const express = require('express');
const { authGuard } = require('../middleware/authGuard');
const { rateLimit } = require('../middleware/rateLimit');
const vouch = require('../controllers/vouchController');

// In-app (signed in): my link + moderation.
const appRouter = express.Router();
appRouter.get('/me', authGuard, vouch.getMine);
appRouter.patch('/:id', authGuard, vouch.review);

// Public (friends, no account): the form at /v/:code.
const publicRouter = express.Router();
const submitLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 10, keyPrefix: 'vouch' });
publicRouter.get('/:code', vouch.publicForm);
publicRouter.post('/:code', submitLimiter, express.urlencoded({ extended: false, limit: '8kb' }), vouch.publicSubmit);

module.exports = { appRouter, publicRouter };
