const express = require('express');
const router = express.Router();
const {
  createMenuItem,
  getMenuItems,
  getMenuByCategory,
  getMenuItemById,
  updateMenuItem,
  toggleAvailability,
  deleteMenuItem
} = require('../middleware/controllers/menuItemController');
const { authenticate, authorize, demoGuard } = require('../middleware/auth');
const {
  checkSubscriptionActive,
  checkMenuItemLimit
} = require('../middleware/checkLimits');

// Get menu items (waiter, kitchen, admin can view)
router.get('/',
  authenticate,
  authorize(['admin', 'waiter', 'kitchen_staff']),
  checkSubscriptionActive,
  getMenuItems
);

// Get menu grouped by category (for waiter order screen)
router.get('/by-category',
  authenticate,
  authorize(['admin', 'waiter', 'kitchen_staff']),
  checkSubscriptionActive,
  getMenuByCategory
);

// Get single menu item
router.get('/:id',
  authenticate,
  authorize(['admin', 'waiter', 'kitchen_staff']),
  getMenuItemById
);

// Admin only — create with limit check
router.post('/',
  authenticate,
  authorize(['admin']),
  demoGuard,
  checkSubscriptionActive,
  checkMenuItemLimit,
  createMenuItem
);

// Admin only — update
router.put('/:id',
  authenticate,
  authorize(['admin']),
  demoGuard,
  checkSubscriptionActive,
  updateMenuItem
);

// Admin only — toggle availability
router.patch('/:id/toggle-availability',
  authenticate,
  authorize(['admin']),
  demoGuard,
  toggleAvailability
);

// Admin only — delete
router.delete('/:id',
  authenticate,
  authorize(['admin']),
  demoGuard,
  deleteMenuItem
);

module.exports = router;