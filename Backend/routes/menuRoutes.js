const express = require('express');
const router = express.Router();
const {
  getMenus,
  createMenu,
  updateMenu,
  deleteMenu
} = require('../middleware/controllers/menuController');
const { authenticate, authorize, demoGuard } = require('../middleware/auth');
const { checkSubscriptionActive } = require('../middleware/checkLimits');

// Get menus (waiter, kitchen, admin can view)
router.get('/',
  authenticate,
  authorize(['admin', 'waiter', 'kitchen_staff']),
  checkSubscriptionActive,
  getMenus
);

// Admin only
router.post('/',
  authenticate,
  authorize(['admin']),
  demoGuard,
  checkSubscriptionActive,
  createMenu
);

router.put('/:id',
  authenticate,
  authorize(['admin']),
  demoGuard,
  checkSubscriptionActive,
  updateMenu
);

router.delete('/:id',
  authenticate,
  authorize(['admin']),
  demoGuard,
  deleteMenu
);

module.exports = router;