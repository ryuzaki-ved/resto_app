const { Subscription, Business, formatSubscription } = require('../../models');

// ==================
// GET ALL SUBSCRIPTIONS
// ==================
const getSubscriptions = async (req, res) => {
  try {
    const subscriptions = await Subscription.findAll({
      where: { is_active: true },
      order: [['package_type', 'ASC']]
    });

    res.json(subscriptions.map(formatSubscription));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ==================
// GET SINGLE SUBSCRIPTION
// ==================
const getSubscriptionById = async (req, res) => {
  try {
    const subscription = await Subscription.findByPk(req.params.id);

    if (!subscription) {
      return res.status(404).json({ error: 'Subscription not found' });
    }

    res.json(formatSubscription(subscription));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ==================
// CREATE SUBSCRIPTION (Super Admin)
// ==================
const createSubscription = async (req, res) => {
  try {
    const {
      name,
      description,
      price,
      discount,
      durationDays,
      features,
      packageType
    } = req.body;

    // Check package type already exists
    const existing = await Subscription.findOne({
      where: { package_type: packageType }
    });

    if (existing) {
      return res.status(400).json({
        error: `Package ${packageType} already exists`
      });
    }

    const subscription = await Subscription.create({
      name,
      description,
      price: price || 0,
      discount: discount || 0,
      duration_days: durationDays || 30,
      package_type: packageType,
      features: features || {
        userLimit: 20,
        menuItemLimit: 50,
        tableLimit: 10,
        hasKitchenDisplay: true,
        hasReports: false,
        hasOnlineOrdering: false,
        hasInventory: false,
        hasPrioritySupport: false
      }
    });

    res.status(201).json({
      message: 'Subscription created successfully',
      subscription: formatSubscription(subscription)
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ==================
// UPDATE SUBSCRIPTION (Super Admin)
// ==================
const updateSubscription = async (req, res) => {
  try {
    const subscription = await Subscription.findByPk(req.params.id);

    if (!subscription) {
      return res.status(404).json({ error: 'Subscription not found' });
    }

    const updates = {};

    if (req.body.name)                    updates.name = req.body.name;
    if (req.body.description !== undefined) updates.description = req.body.description;
    if (req.body.price !== undefined)     updates.price = req.body.price;
    if (req.body.discount !== undefined)  updates.discount = req.body.discount;
    if (req.body.durationDays !== undefined) updates.duration_days = req.body.durationDays;
    if (req.body.features)                updates.features = req.body.features;
    if (req.body.isActive !== undefined)  updates.is_active = req.body.isActive;

    await subscription.update(updates);

    // If features updated notify all businesses
    if (req.body.features) {
      const affectedBusinesses = await Business.count({
        where: { current_subscription_id: subscription.id }
      });

      return res.json({
        message: 'Subscription updated successfully',
        subscription: formatSubscription(subscription),
        affectedBusinesses
      });
    }

    res.json({
      message: 'Subscription updated successfully',
      subscription: formatSubscription(subscription)
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ==================
// DELETE SUBSCRIPTION (Super Admin)
// ==================
const deleteSubscription = async (req, res) => {
  try {
    const subscription = await Subscription.findByPk(req.params.id);

    if (!subscription) {
      return res.status(404).json({ error: 'Subscription not found' });
    }

    // Check if any business is using this subscription
    const businessCount = await Business.count({
      where: { current_subscription_id: subscription.id }
    });

    if (businessCount > 0) {
      return res.status(400).json({
        error: `Cannot delete. ${businessCount} business(es) are using this subscription.`
      });
    }

    // Soft delete
    await subscription.update({ is_active: false });

    res.json({ message: 'Subscription deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ==================
// SEED PACKAGES (Super Admin)
// ==================
const seedPackages = async (req, res) => {
  try {
    const packages = [
      {
        name: 'Package A',
        description: 'Perfect for small restaurants just getting started',
        price: 0,
        discount: 0,
        duration_days: 30,
        package_type: 'A',
        features: {
          userLimit: 20,
          menuItemLimit: 50,
          tableLimit: 10,
          hasKitchenDisplay: true,
          hasReports: false,
          hasOnlineOrdering: false,
          hasInventory: false,
          hasPrioritySupport: false
        }
      },
      {
        name: 'Package B',
        description: 'Perfect for medium restaurants looking to grow',
        price: 0,
        discount: 0,
        duration_days: 30,
        package_type: 'B',
        features: {
          userLimit: 50,
          menuItemLimit: 150,
          tableLimit: 30,
          hasKitchenDisplay: true,
          hasReports: true,
          hasOnlineOrdering: false,
          hasInventory: true,
          hasPrioritySupport: false
        }
      },
      {
        name: 'Package C',
        description: 'Perfect for large restaurants and chains',
        price: 0,
        discount: 0,
        duration_days: 30,
        package_type: 'C',
        features: {
          userLimit: 999,
          menuItemLimit: 999,
          tableLimit: 999,
          hasKitchenDisplay: true,
          hasReports: true,
          hasOnlineOrdering: true,
          hasInventory: true,
          hasPrioritySupport: true
        }
      }
    ];

    const created = [];
    const skipped = [];

    for (const pkg of packages) {
      const existing = await Subscription.findOne({
        where: { package_type: pkg.package_type }
      });

      if (existing) {
        skipped.push(pkg.name);
      } else {
        const newPkg = await Subscription.create(pkg);
        created.push(formatSubscription(newPkg));
      }
    }

    res.json({
      message: 'Packages seeded successfully',
      created,
      skipped
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = {
  getSubscriptions,
  getSubscriptionById,
  createSubscription,
  updateSubscription,
  deleteSubscription,
  seedPackages
};