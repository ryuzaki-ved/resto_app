const express = require('express');
const router = express.Router();
const {
  signup,
  login,
  getMe,
  initializeSuperAdmin,
  createSuperAdmin,
  impersonateBusiness,
  demoLogin
} = require('../middleware/controllers/authController');
const { authenticate, authorize } = require('../middleware/auth');

// Public routes (no login required)
router.post('/signup', signup);
router.post('/login', login);
router.post('/demo-login', demoLogin);
router.post('/init-super-admin', initializeSuperAdmin);

// Protected routes (login required)
router.get('/me', authenticate, getMe);

// Super admin only routes
router.post('/create-super-admin',
  authenticate,
  authorize(['super_admin']),
  createSuperAdmin
);

router.post('/impersonate/:businessId',
  authenticate,
  authorize(['super_admin']),
  impersonateBusiness
);

module.exports = router;