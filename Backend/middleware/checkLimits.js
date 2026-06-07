const { Business, Subscription, MenuItem, User } = require('../models');

const checkStaffLimit = async (req, res, next) => {
  try {
    const businessId = req.businessId;

    const business = await Business.findByPk(businessId, {
      include: [{ model: Subscription, as: 'currentSubscription' }]
    });

    if (!business) {
      return res.status(404).json({ error: 'Business not found' });
    }

    // Check if subscription exists
    if (!business.currentSubscription) {
      return res.status(403).json({
        error: 'Active subscription required to add staff members'
      });
    }

    // Get limit from subscription features
    const staffLimit = business.currentSubscription.features?.userLimit || 20;

    // Count current active staff
    const currentStaff = await User.count({
      where: {
        business_id: businessId,
        is_active: true
      }
    });

    // Check if limit reached
    if (currentStaff >= staffLimit) {
      return res.status(403).json({
        error: `Staff limit reached (${currentStaff}/${staffLimit}). Please upgrade your plan to add more staff.`,
        currentCount: currentStaff,
        limit: staffLimit,
        packageType: business.currentSubscription.package_type
      });
    }

    // Attach limit info to request
    req.staffLimit = staffLimit;
    req.currentStaffCount = currentStaff;

    next();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const checkMenuItemLimit = async (req, res, next) => {
  try {
    const businessId = req.businessId;

    const business = await Business.findByPk(businessId, {
      include: [{ model: Subscription, as: 'currentSubscription' }]
    });

    if (!business) {
      return res.status(404).json({ error: 'Business not found' });
    }

    // Check if subscription exists
    if (!business.currentSubscription) {
      return res.status(403).json({
        error: 'Active subscription required to add menu items'
      });
    }

    // Get limit from subscription features
    const menuItemLimit = business.currentSubscription.features?.menuItemLimit || 50;

    // Count current active menu items
    const currentMenuItems = await MenuItem.count({
      where: {
        business_id: businessId,
        is_active: true
      }
    });

    // Check if limit reached
    if (currentMenuItems >= menuItemLimit) {
      return res.status(403).json({
        error: `Menu item limit reached (${currentMenuItems}/${menuItemLimit}). Please upgrade your plan to add more items.`,
        currentCount: currentMenuItems,
        limit: menuItemLimit,
        packageType: business.currentSubscription.package_type
      });
    }

    // Attach limit info to request
    req.menuItemLimit = menuItemLimit;
    req.currentMenuItemCount = currentMenuItems;

    next();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const checkSubscriptionActive = async (req, res, next) => {
  try {
    const businessId = req.businessId;

    if (!businessId) return next();

    const business = await Business.findByPk(businessId, {
      include: [{ model: Subscription, as: 'currentSubscription' }]
    });

    if (!business) {
      return res.status(404).json({ error: 'Business not found' });
    }

    // Super admin bypass
    if (req.userRole === 'super_admin') return next();

    // Check subscription exists
    if (!business.currentSubscription) {
      return res.status(403).json({
        error: 'No active subscription found. Please subscribe to a plan.',
        code: 'NO_SUBSCRIPTION'
      });
    }

    // Check subscription expiry
    if (business.subscription_end_date) {
      const now = new Date();
      const endDate = new Date(business.subscription_end_date);
      const daysLeft = Math.ceil((endDate - now) / (1000 * 60 * 60 * 24));

      // Subscription expired
      if (daysLeft < 0) {
        return res.status(403).json({
          error: 'Your subscription has expired. Please renew to continue.',
          code: 'SUBSCRIPTION_EXPIRED',
          expiredOn: business.subscription_end_date
        });
      }

      // Subscription expiring soon — warn but allow
      if (daysLeft <= 7) {
        res.setHeader('X-Subscription-Warning',
          `Your subscription expires in ${daysLeft} days`
        );
      }

      // Attach days left to request
      req.subscriptionDaysLeft = daysLeft;
    }

    next();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = {
  checkStaffLimit,
  checkMenuItemLimit,
  checkSubscriptionActive
};