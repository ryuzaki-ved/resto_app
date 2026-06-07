const { User, Business, Subscription, formatUser } = require('../../models');
const { Op } = require('sequelize');

// ==================
// CREATE USER (Admin)
// ==================
const createUser = async (req, res) => {
  try {
    const {
      firstName,
      lastName,
      email,
      password,
      role,
      businessId: bodyBusinessId
    } = req.body;

    const businessId =
      req.userRole === 'super_admin' ? bodyBusinessId : req.businessId;

    if (!businessId) {
      return res.status(400).json({ error: 'Business ID is required' });
    }

    // Check email exists
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ error: 'Email already exists' });
    }

    // Validate role
    if (!['waiter', 'kitchen_staff', 'admin'].includes(role)) {
      return res.status(400).json({
        error: 'Invalid role. Use waiter, kitchen_staff, or admin'
      });
    }

    // Create user
    const newUser = await User.create({
      first_name: firstName,
      last_name: lastName,
      email,
      password,
      role,
      business_id: businessId
    });

    // Increment staff count
    await Business.increment('total_users', {
      where: { id: businessId }
    });

    res.status(201).json({
      message: 'User created successfully',
      user: formatUser(newUser)
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ==================
// GET BUSINESS USERS
// ==================
const getBusinessUsers = async (req, res) => {
  try {
    let users;

    if (req.userRole === 'super_admin') {
      // Super admin sees all users except super admins
      users = await User.findAll({
        where: { role: { [Op.ne]: 'super_admin' } },
        attributes: { exclude: ['password'] },
        include: [
          {
            model: Business,
            as: 'business',
            attributes: ['id', 'business_name', 'email']
          }
        ],
        order: [['created_at', 'DESC']]
      });
    } else {
      // Admin sees only their own business users
      users = await User.findAll({
        where: {
          business_id: req.businessId,
          is_active: true,
          role: { [Op.ne]: 'super_admin' }
        },
        attributes: { exclude: ['password'] },
        order: [['created_at', 'DESC']]
      });
    }

    res.json(users.map(formatUser));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ==================
// GET USER BY ID
// ==================
const getUserById = async (req, res) => {
  try {
    const where =
      req.userRole === 'super_admin'
        ? { id: req.params.userId }
        : { id: req.params.userId, business_id: req.businessId };

    const user = await User.findOne({
      where,
      attributes: { exclude: ['password'] },
      include: [
        {
          model: Business,
          as: 'business',
          attributes: ['id', 'business_name']
        }
      ]
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(formatUser(user));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ==================
// UPDATE USER
// ==================
const updateUser = async (req, res) => {
  try {
    const { userId } = req.params;

    const where =
      req.userRole === 'super_admin'
        ? { id: userId, role: { [Op.ne]: 'super_admin' } }
        : { id: userId, business_id: req.businessId };

    const user = await User.findOne({ where });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check email not taken
    if (req.body.email && req.body.email !== user.email) {
      const exists = await User.findOne({
        where: { email: req.body.email }
      });
      if (exists) {
        return res.status(400).json({ error: 'Email already in use' });
      }
    }

    const updates = {};
    if (req.body.firstName) updates.first_name = req.body.firstName;
    if (req.body.lastName)  updates.last_name  = req.body.lastName;
    if (req.body.email)     updates.email      = req.body.email;
    if (req.body.password)  updates.password   = req.body.password;
    if (req.body.role && ['waiter', 'kitchen_staff', 'admin'].includes(req.body.role)) {
      updates.role = req.body.role;
    }

    await user.update(updates);

    const updated = await User.findByPk(userId, {
      attributes: { exclude: ['password'] }
    });

    res.json({
      message: 'User updated successfully',
      user: formatUser(updated)
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ==================
// DELETE USER (Soft Delete)
// ==================
const deleteUser = async (req, res) => {
  try {
    const { userId } = req.params;

    const where =
      req.userRole === 'super_admin'
        ? { id: userId, role: { [Op.ne]: 'super_admin' } }
        : { id: userId, business_id: req.businessId };

    const user = await User.findOne({ where });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Soft delete
    await user.update({ is_active: false });

    // Safely decrement staff count
    if (user.business_id) {
      await Business.decrement('total_users', {
        where: {
          id: user.business_id,
          total_users: { [Op.gt]: 0 }
        }
      });
    }

    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ==================
// GET STAFF BY ROLE
// ==================
const getStaffByRole = async (req, res) => {
  try {
    const { role } = req.params;

    const validRoles = ['waiter', 'kitchen_staff', 'admin'];
    if (!validRoles.includes(role)) {
      return res.status(400).json({ error: 'Invalid role' });
    }

    const users = await User.findAll({
      where: {
        business_id: req.businessId,
        role,
        is_active: true
      },
      attributes: { exclude: ['password'] },
      order: [['first_name', 'ASC']]
    });

    res.json(users.map(formatUser));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ==================
// GET STAFF SUMMARY (Admin)
// ==================
const getStaffSummary = async (req, res) => {
  try {
    const businessId = req.businessId;

    const business = await Business.findByPk(businessId, {
      include: [{ model: Subscription, as: 'currentSubscription' }]
    });

    const totalStaff = await User.count({
      where: { business_id: businessId, is_active: true }
    });

    const waiters = await User.count({
      where: { business_id: businessId, role: 'waiter', is_active: true }
    });

    const kitchenStaff = await User.count({
      where: {
        business_id: businessId,
        role: 'kitchen_staff',
        is_active: true
      }
    });

    const admins = await User.count({
      where: { business_id: businessId, role: 'admin', is_active: true }
    });

    const staffLimit =
      business?.currentSubscription?.features?.userLimit || 20;

    res.json({
      totalStaff,
      staffLimit,
      remainingSlots: Math.max(0, staffLimit - totalStaff),
      breakdown: {
        waiters,
        kitchenStaff,
        admins
      },
      packageType: business?.currentSubscription?.package_type || 'A'
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ==================
// GET ALL USERS (Super Admin)
// ==================
const getAllUsers = async (req, res) => {
  try {
    const users = await User.findAll({
      attributes: { exclude: ['password'] },
      include: [
        {
          model: Business,
          as: 'business',
          attributes: ['id', 'business_name', 'email']
        }
      ],
      order: [['created_at', 'DESC']]
    });

    res.json(users.map(formatUser));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = {
  createUser,
  getBusinessUsers,
  getUserById,
  updateUser,
  deleteUser,
  getStaffByRole,
  getStaffSummary,
  getAllUsers
};