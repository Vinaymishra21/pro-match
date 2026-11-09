const express = require('express');
const { authGuard } = require('../middleware/authGuard');
const {
  getMe,
  updatePushToken,
  updateProfession,
  verifyProfession,
  updateProfile,
  getReferral,
  updateSafety,
  deactivateAccount,
  reactivateAccount,
  deleteAccount
} = require('../controllers/userController');

const router = express.Router();

router.get('/me', authGuard, getMe);
router.patch('/push-token', authGuard, updatePushToken);
router.patch('/profession', authGuard, updateProfession);
router.post('/verify-profession', authGuard, verifyProfession);
router.patch('/me', authGuard, updateProfile);
router.get('/referral', authGuard, getReferral);
router.patch('/safety', authGuard, updateSafety);
router.post('/deactivate', authGuard, deactivateAccount);
router.post('/reactivate', authGuard, reactivateAccount);
router.delete('/me', authGuard, deleteAccount);

module.exports = router;
