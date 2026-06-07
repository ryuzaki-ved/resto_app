const express = require('express');
const router = express.Router();
const {
  initiatePayment,
  completePayment,
  getPaymentHistory,
  getAllPayments,
  getUPIApps,
  getPaymentSummary
} = require('../middleware/controllers/paymentController');
const { authenticate, authorize } = require('../middleware/auth');

// Admin only routes
router.post('/initiate',
  authenticate,
  authorize(['admin']),
  initiatePayment
);

router.post('/complete',
  authenticate,
  authorize(['admin']),
  completePayment
);

router.get('/history',
  authenticate,
  authorize(['admin']),
  getPaymentHistory
);

router.get('/summary',
  authenticate,
  authorize(['admin']),
  getPaymentSummary
);

router.get('/upi-apps',
  authenticate,
  authorize(['admin']),
  getUPIApps
);

// Super admin only
router.get('/all',
  authenticate,
  authorize(['super_admin']),
  getAllPayments
);

module.exports = router;