const express = require('express');
const { adminGuard } = require('../middleware/adminGuard');
const admin = require('../controllers/adminController');

const router = express.Router();

// Public (login). Everything else requires a valid admin token.
router.post('/login', admin.login);

router.get('/stats', adminGuard, admin.getStats);
router.get('/analytics', adminGuard, admin.getAnalytics);
router.get('/users', adminGuard, admin.listUsers);
router.get('/users/:id', adminGuard, admin.getUser);
router.post('/users/:id/action', adminGuard, admin.userAction);
router.get('/reports', adminGuard, admin.listReports);
router.post('/reports/:id', adminGuard, admin.updateReport);
router.get('/verifications', adminGuard, admin.listVerifications);
router.post('/verifications/:id', adminGuard, admin.reviewVerification);
router.get('/matches', adminGuard, admin.listMatches);
router.get('/matches/:id/messages', adminGuard, admin.getConversation);
router.get('/professions/unmapped', adminGuard, admin.listUnmappedProfessions);
router.post('/professions/map', adminGuard, admin.mapProfession);
router.get('/promos', adminGuard, admin.listPromos);
router.post('/promos', adminGuard, admin.createPromo);
router.get('/promos/:id/redemptions', adminGuard, admin.promoRedemptions);
router.post('/promos/:id/toggle', adminGuard, admin.togglePromo);
router.get('/presale', adminGuard, admin.listPresale);
router.get('/waitlist', adminGuard, admin.listWaitlist);

module.exports = router;
