const { Business, Subscription, User, formatBusiness } = require('../../models');
const { Op } = require('sequelize');

// ==================
// GET BUSINESS SETTINGS
// ==================
const getBusinessSettings = async (req, res) => {
  try {
    const business = await Business.findByPk(req.businessId, {
      include: [{ model: Subscription, as: 'currentSubscription' }]
    });

    if (!business) {
      return res.status(404).json({ error: 'Business not found' });
    }

    // Check subscription expiry
    let subscriptionWarning = null;
    if (business.subscription_end_date) {
      const now = new Date();
      const endDate = new Date(business.subscription_end_date);
      const daysLeft = Math.ceil((endDate - now) / (1000 * 60 * 60 * 24));

      if (daysLeft <= 7 && daysLeft >= 0) {
        subscriptionWarning = `Your subscription expires in ${daysLeft} days. Please renew.`;
      }
      if (daysLeft < 0) {
        subscriptionWarning = 'Your subscription has expired. Please renew immediately.';
      }
    }

    res.json({
      business: formatBusiness(business),
      subscriptionWarning
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ==================
// UPDATE BUSINESS SETTINGS
// ==================
const updateBusinessSettings = async (req, res) => {
  try {
    const business = await Business.findByPk(req.businessId);

    if (!business) {
      return res.status(404).json({ error: 'Business not found' });
    }

    const updates = {};

    // Allowed fields to update
    if (req.body.businessName !== undefined) updates.business_name = req.body.businessName;
    if (req.body.phone !== undefined)        updates.phone = req.body.phone;
    if (req.body.address !== undefined)      updates.address = req.body.address;
    if (req.body.city !== undefined)         updates.city = req.body.city;
    if (req.body.state !== undefined)        updates.state = req.body.state;
    if (req.body.zipCode !== undefined)      updates.zip_code = req.body.zipCode;
    if (req.body.businessType !== undefined) updates.business_type = req.body.businessType;

    await business.update(updates);

    await business.reload({
      include: [{ model: Subscription, as: 'currentSubscription' }]
    });

    res.json({
      message: 'Business settings updated successfully',
      business: formatBusiness(business)
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ==================
// UPDATE THEME
// ==================
const updateTheme = async (req, res) => {
  try {
    const business = await Business.findByPk(req.businessId);

    if (!business) {
      return res.status(404).json({ error: 'Business not found' });
    }

    const theme = {
      ...(business.theme || {}),
      backgroundColor: req.body.backgroundColor || '#FFF8F0',
      primaryColor: req.body.primaryColor || '#4A0E0E',
      accentColor: req.body.accentColor || '#D4AF37',
      ...(req.body.logo !== undefined && { logo: req.body.logo })
    };

    await business.update({ theme });

    res.json({
      message: 'Theme updated successfully',
      theme: business.theme
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ==================
// GET ALL BUSINESSES (Super Admin)
// ==================
const getAllBusinesses = async (req, res) => {
  try {
    const businesses = await Business.findAll({
      include: [
        {
          model: User,
          as: 'owner',
          attributes: ['id', 'first_name', 'last_name', 'email']
        },
        { model: Subscription, as: 'currentSubscription' }
      ],
      order: [['created_at', 'DESC']]
    });

    res.json(
      businesses.map((b) => ({
        ...formatBusiness(b),
        owner: b.owner
          ? {
              id: b.owner.id,
              firstName: b.owner.first_name,
              lastName: b.owner.last_name,
              email: b.owner.email
            }
          : null
      }))
    );
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ==================
// GET BUSINESS DASHBOARD SUMMARY
// ==================
const getBusinessDashboard = async (req, res) => {
  try {
    const businessId = req.businessId;

    const business = await Business.findByPk(businessId, {
      include: [{ model: Subscription, as: 'currentSubscription' }]
    });

    if (!business) {
      return res.status(404).json({ error: 'Business not found' });
    }

    // Get staff count
    const totalStaff = await User.count({
      where: { business_id: businessId, is_active: true }
    });

    // Get subscription info
    const staffLimit =
      business.currentSubscription?.features?.userLimit || 20;
    const menuItemLimit =
      business.currentSubscription?.features?.menuItemLimit || 50;

    // Check subscription expiry
    let daysLeft = null;
    let subscriptionWarning = null;

    if (business.subscription_end_date) {
      const now = new Date();
      const endDate = new Date(business.subscription_end_date);
      daysLeft = Math.ceil((endDate - now) / (1000 * 60 * 60 * 24));

      if (daysLeft <= 7 && daysLeft >= 0) {
        subscriptionWarning = `Subscription expires in ${daysLeft} days!`;
      }
      if (daysLeft < 0) {
        subscriptionWarning = 'Subscription expired! Please renew immediately.';
      }
    }

    res.json({
      business: formatBusiness(business),
      summary: {
        totalStaff,
        staffLimit,
        remainingStaffSlots: Math.max(0, staffLimit - totalStaff),
        totalMenuItems: business.total_menu_items,
        menuItemLimit,
        remainingMenuSlots: Math.max(0, menuItemLimit - business.total_menu_items),
        packageType: business.currentSubscription?.package_type || null,
        subscriptionDaysLeft: daysLeft,
        subscriptionWarning
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ==================
// ACTIVATE DEMO
// ==================
const activateDemo = async (req, res) => {
  try {
    const business = await Business.findByPk(req.businessId);

    if (!business) {
      return res.status(404).json({ error: 'Business not found' });
    }

    await business.update({ is_demo: true });

    res.json({
      message: 'Demo mode activated',
      business: formatBusiness(business)
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ==================
// IMPERSONATE BUSINESS (Super Admin)
// ==================
const getBusinessStats = async (req, res) => {
  try {
    // Super admin only
    const totalBusinesses = await Business.count();
    const activeSubscriptions = await Business.count({
      where: {
        current_subscription_id: { [Op.ne]: null },
        subscription_end_date: { [Op.gt]: new Date() }
      }
    });

    const expiredSubscriptions = await Business.count({
      where: {
        subscription_end_date: { [Op.lt]: new Date() }
      }
    });

    const packageACount = await Business.count({
      include: [{
        model: Subscription,
        as: 'currentSubscription',
        where: { package_type: 'A' }
      }]
    });

    const packageBCount = await Business.count({
      include: [{
        model: Subscription,
        as: 'currentSubscription',
        where: { package_type: 'B' }
      }]
    });

    const packageCCount = await Business.count({
      include: [{
        model: Subscription,
        as: 'currentSubscription',
        where: { package_type: 'C' }
      }]
    });

    res.json({
      totalBusinesses,
      activeSubscriptions,
      expiredSubscriptions,
      packageBreakdown: {
        packageA: packageACount,
        packageB: packageBCount,
        packageC: packageCCount
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = {
  getBusinessSettings,
  updateBusinessSettings,
  updateTheme,
  getAllBusinesses,
  getBusinessDashboard,
  activateDemo,
  getBusinessStats
};