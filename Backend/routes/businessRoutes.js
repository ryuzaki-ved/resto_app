const express = require('express');
const router = express.Router();
const {
  getBusinessSettings,
  updateBusinessSettings,
  updateTheme,
  getAllBusinesses,
  getBusinessDashboard,
  activateDemo,
  getBusinessStats
} = require('../middleware/controllers/businessController');
const { authenticate, authorize, demoGuard } = require('../middleware/auth');
const { checkSubscriptionActive } = require('../middleware/checkLimits');

// Admin routes
router.get('/settings',
  authenticate,
  authorize(['admin', 'super_admin']),
  getBusinessSettings
);

router.put('/settings',
  authenticate,
  authorize(['admin']),
  demoGuard,
  updateBusinessSettings
);

router.put('/theme',
  authenticate,
  authorize(['admin']),
  demoGuard,
  updateTheme
);

router.get('/dashboard',
  authenticate,
  authorize(['admin']),
  checkSubscriptionActive,
  getBusinessDashboard
);

router.post('/activate-demo',
  authenticate,
  authorize(['admin', 'super_admin']),
  activateDemo
);

// Super admin only routes
router.get('/all',
  authenticate,
  authorize(['super_admin']),
  getAllBusinesses
);

router.get('/stats',
  authenticate,
  authorize(['super_admin']),
  getBusinessStats
);

module.exports = router;