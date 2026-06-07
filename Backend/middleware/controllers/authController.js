const { User, Business, Subscription, formatUser, formatBusiness } = require('../../models');
const jwt = require('jsonwebtoken');
const { sequelize } = require('../../config/database');
const { Op } = require('sequelize');

// ==================
// GENERATE TOKEN
// ==================
const generateToken = (user, businessId) => {
  return jwt.sign(
    {
      userId: user.id,
      email: user.email,
      role: user.role,
      businessId: businessId || null
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRY || '7d' }
  );
};

// ==================
// SIGNUP
// ==================
const signup = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { firstName, lastName, email, password, businessName } = req.body;

    // Check if email exists
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      await t.rollback();
      return res.status(400).json({ error: 'Email already exists' });
    }

    // Create Business
    const business = await Business.create(
      {
        business_name: businessName,
        email,
        theme: {
          backgroundColor: '#FFF8F0',
          primaryColor: '#4A0E0E',
          accentColor: '#D4AF37'
        }
      },
      { transaction: t }
    );

    // Create Admin User
    const newUser = await User.create(
      {
        first_name: firstName,
        last_name: lastName,
        email,
        password,
        role: 'admin',
        business_id: business.id
      },
      { transaction: t }
    );

    // Link owner to business
    await business.update({ owner_id: newUser.id }, { transaction: t });
    await t.commit();

    const token = generateToken(newUser, business.id);

    res.status(201).json({
      message: 'Signup successful',
      token,
      user: formatUser(newUser),
      business: formatBusiness(business)
    });
  } catch (error) {
    await t.rollback();
    res.status(500).json({ error: error.message });
  }
};

// ==================
// LOGIN
// ==================
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Find active user with business and subscription
    const user = await User.findOne({
      where: { email, is_active: true },
      include: [
        {
          model: Business,
          as: 'business',
          include: [{ model: Subscription, as: 'currentSubscription' }]
        }
      ]
    });

    if (!user) {
      return res.status(400).json({ error: 'Invalid credentials' });
    }

    // Check password
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return res.status(400).json({ error: 'Invalid credentials' });
    }

    const token = generateToken(user, user.business?.id);

    res.json({
      message: 'Login successful',
      token,
      user: formatUser(user),
      business: formatBusiness(user.business)
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ==================
// GET ME
// ==================
const getMe = async (req, res) => {
  try {
    const user = await User.findByPk(req.userId, {
      attributes: { exclude: ['password'] },
      include: [
        {
          model: Business,
          as: 'business',
          include: [{ model: Subscription, as: 'currentSubscription' }]
        }
      ]
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check subscription expiry warning
    let subscriptionWarning = null;
    if (user.business?.subscription_end_date) {
      const now = new Date();
      const endDate = new Date(user.business.subscription_end_date);
      const daysLeft = Math.ceil((endDate - now) / (1000 * 60 * 60 * 24));
      if (daysLeft <= 7 && daysLeft >= 0) {
        subscriptionWarning = `Your subscription expires in ${daysLeft} days. Please renew to avoid interruption.`;
      }
      if (daysLeft < 0) {
        subscriptionWarning = 'Your subscription has expired. Please renew immediately.';
      }
    }

    res.json({
      user: formatUser(user),
      business: formatBusiness(user.business),
      subscriptionWarning
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ==================
// INITIALIZE SUPER ADMIN
// ==================
const initializeSuperAdmin = async (req, res) => {
  try {
    // Check init secret header for security
    if (req.headers['x-init-secret'] !== process.env.INIT_SECRET) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const email = process.env.SUPER_ADMIN_EMAIL;
    const password = process.env.SUPER_ADMIN_PASSWORD;

    if (!email || !password) {
      return res.status(400).json({
        error: 'SUPER_ADMIN_EMAIL and SUPER_ADMIN_PASSWORD must be set'
      });
    }

    const superAdminByEmail = await User.findOne({ where: { email } });
    if (superAdminByEmail) {
      if (superAdminByEmail.role !== 'super_admin') {
        return res.status(400).json({ error: 'Email already exists' });
      }
      await superAdminByEmail.update({ password, is_active: true });
      await User.update(
        { is_active: false },
        { where: { role: 'super_admin', id: { [Op.ne]: superAdminByEmail.id } } }
      );
      return res.json({ message: 'Super admin credentials updated successfully' });
    }

    const existingSuperAdmin = await User.findOne({
      where: { role: 'super_admin' },
      order: [['id', 'ASC']]
    });

    if (existingSuperAdmin) {
      await existingSuperAdmin.update({ email, password, is_active: true });
      await User.update(
        { is_active: false },
        { where: { role: 'super_admin', id: { [Op.ne]: existingSuperAdmin.id } } }
      );
      return res.json({ message: 'Super admin credentials updated successfully' });
    }

    await User.create({
      first_name: 'Super',
      last_name: 'Admin',
      email,
      password,
      role: 'super_admin'
    });

    res.json({ message: 'Super admin created successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ==================
// CREATE SUPER ADMIN
// ==================
const createSuperAdmin = async (req, res) => {
  try {
    const { firstName, lastName, email, password } = req.body;
    const existing = await User.findOne({ where: { email } });
    if (existing) {
      return res.status(400).json({ error: 'Email already exists' });
    }

    const newUser = await User.create({
      first_name: firstName,
      last_name: lastName,
      email,
      password,
      role: 'super_admin'
    });

    res.status(201).json({
      message: 'Super admin created',
      user: formatUser(newUser)
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ==================
// IMPERSONATE BUSINESS
// ==================
const impersonateBusiness = async (req, res) => {
  try {
    // Internal security check
    if (req.userRole !== 'super_admin') {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const businessId = req.params.businessId;
    const business = await Business.findByPk(businessId, {
      include: [{ model: Subscription, as: 'currentSubscription' }]
    });

    if (!business) {
      return res.status(404).json({ error: 'Business not found' });
    }

    const user = await User.findByPk(req.userId);
    const token = generateToken(user, business.id);

    res.json({
      message: 'Impersonating business',
      token,
      business: formatBusiness(business)
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ==================
// DEMO LOGIN
// ==================
const demoLogin = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const demoEmail = 'demo@restaurant.com';

    let user = await User.findOne({
      where: { email: demoEmail },
      include: [
        {
          model: Business,
          as: 'business',
          include: [{ model: Subscription, as: 'currentSubscription' }]
        }
      ]
    });

    if (!user) {
      // Find Package A for demo
      const packageA = await Subscription.findOne({
        where: { package_type: 'A' }
      });

      // Create Demo Business
      const business = await Business.create(
        {
          business_name: 'Demo Restaurant',
          email: demoEmail,
          subscription_id: packageA ? packageA.id : null,
          theme: {
            backgroundColor: '#FFF8F0',
            primaryColor: '#4A0E0E',
            accentColor: '#D4AF37'
          }
        },
        { transaction: t }
      );

      // Create Demo User
      user = await User.create(
        {
          first_name: 'Demo',
          last_name: 'User',
          email: demoEmail,
          password: process.env.DEMO_PASSWORD || 'demoPassword123!',
          role: 'admin',
          business_id: business.id
        },
        { transaction: t }
      );

      await business.update({ owner_id: user.id }, { transaction: t });
      await t.commit();

      // Refetch with includes
      user = await User.findOne({
        where: { email: demoEmail },
        include: [
          {
            model: Business,
            as: 'business',
            include: [{ model: Subscription, as: 'currentSubscription' }]
          }
        ]
      });
    } else {
      await t.rollback();
    }

    const token = generateToken(user, user.business?.id);

    res.json({
      message: 'Demo login successful',
      token,
      user: formatUser(user),
      business: formatBusiness(user.business)
    });
  } catch (error) {
    if (!t.finished) await t.rollback();
    res.status(500).json({ error: error.message });
  }
};

module.exports = {
  signup,
  login,
  getMe,
  initializeSuperAdmin,
  createSuperAdmin,
  impersonateBusiness,
  demoLogin
};