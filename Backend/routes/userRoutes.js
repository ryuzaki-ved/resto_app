const express = require('express');
const router = express.Router();
const {
  createUser,
  getBusinessUsers,
  getUserById,
  updateUser,
  deleteUser,
  getStaffByRole,
  getStaffSummary,
  getAllUsers
} = require('../middleware/controllers/userController');
const { authenticate, authorize, demoGuard } = require('../middleware/auth');
const {
  checkSubscriptionActive,
  checkStaffLimit
} = require('../middleware/checkLimits');

// Admin routes
router.post('/',
  authenticate,
  authorize(['admin', 'super_admin']),
  demoGuard,
  checkSubscriptionActive,
  checkStaffLimit,
  createUser
);

router.get('/',
  authenticate,
  authorize(['admin', 'super_admin']),
  getBusinessUsers
);

router.get('/summary',
  authenticate,
  authorize(['admin']),
  getStaffSummary
);

router.get('/role/:role',
  authenticate,
  authorize(['admin']),
  getStaffByRole
);

router.get('/:userId',
  authenticate,
  authorize(['admin', 'super_admin']),
  getUserById
);

router.put('/:userId',
  authenticate,
  authorize(['admin', 'super_admin']),
  demoGuard,
  updateUser
);

router.delete('/:userId',
  authenticate,
  authorize(['admin', 'super_admin']),
  demoGuard,
  deleteUser
);

// Super admin only
router.get('/admin/all',
  authenticate,
  authorize(['super_admin']),
  getAllUsers
);

module.exports = router;