const express = require('express');
const router = express.Router();
const {
  createOrder,
  getOrders,
  getOrderById,
  updateOrderStatus,
  generateBill,
  getKitchenOrders,
  getKitchenHistory,
  getOrderHistory
} = require('../middleware/controllers/orderController');
const { authenticate, authorize, demoGuard } = require('../middleware/auth');
const { checkSubscriptionActive } = require('../middleware/checkLimits');

// Waiter routes
router.post('/',
  authenticate,
  authorize(['waiter', 'admin']),
  demoGuard,
  checkSubscriptionActive,
  createOrder
);

router.get('/',
  authenticate,
  authorize(['waiter', 'admin']),
  checkSubscriptionActive,
  getOrders
);

router.get('/:id',
  authenticate,
  authorize(['waiter', 'admin', 'kitchen_staff']),
  getOrderById
);

// Kitchen routes
router.get('/kitchen/active',
  authenticate,
  authorize(['kitchen_staff', 'admin']),
  checkSubscriptionActive,
  getKitchenOrders
);

router.get('/kitchen/history',
  authenticate,
  authorize(['kitchen_staff', 'admin']),
  checkSubscriptionActive,
  getKitchenHistory
);

router.patch('/:id/status',
  authenticate,
  authorize(['kitchen_staff', 'admin']),
  demoGuard,
  updateOrderStatus
);

// Admin only routes
router.post('/:id/bill',
  authenticate,
  authorize(['admin']),
  demoGuard,
  generateBill
);

router.get('/admin/history',
  authenticate,
  authorize(['admin']),
  checkSubscriptionActive,
  getOrderHistory
);

module.exports = router;