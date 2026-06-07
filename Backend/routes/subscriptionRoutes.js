const express = require('express');
const router = express.Router();
const {
  getSubscriptions,
  getSubscriptionById,
  createSubscription,
  updateSubscription,
  deleteSubscription,
  seedPackages
} = require('../middleware/controllers/subscriptionController');
const { authenticate, authorize } = require('../middleware/auth');

// Public — anyone can view packages
router.get('/', getSubscriptions);
router.get('/:id', getSubscriptionById);

// Super admin only
router.post('/',
  authenticate,
  authorize(['super_admin']),
  createSubscription
);

router.put('/:id',
  authenticate,
  authorize(['super_admin']),
  updateSubscription
);

router.delete('/:id',
  authenticate,
  authorize(['super_admin']),
  deleteSubscription
);

// Seed all packages at once
router.post('/seed/packages',
  authenticate,
  authorize(['super_admin']),
  seedPackages
);

module.exports = router;