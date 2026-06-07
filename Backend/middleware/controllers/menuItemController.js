const { MenuItem, Menu, Business, formatMenuItem } = require('../../models');
const { Op } = require('sequelize');

// ==================
// CREATE MENU ITEM
// ==================
const createMenuItem = async (req, res) => {
  try {
    const {
      menuId,
      name,
      description,
      price,
      discountPrice,
      imageUrl,
      isVeg,
      spiceLevel,
      preparationTime,
      calories,
      allergens,
      tags
    } = req.body;

    const businessId = req.businessId;

    // Check menu exists and belongs to business
    const menu = await Menu.findOne({
      where: { id: menuId, business_id: businessId }
    });

    if (!menu) {
      return res.status(404).json({ error: 'Menu category not found' });
    }

    // Create menu item
    const menuItem = await MenuItem.create({
      business_id: businessId,
      menu_id: menuId,
      name,
      description,
      price,
      discount_price: discountPrice || null,
      image_url: imageUrl || null,
      is_veg: isVeg !== undefined ? isVeg : true,
      spice_level: spiceLevel || null,
      preparation_time: preparationTime || null,
      calories: calories || null,
      allergens: allergens || [],
      tags: tags || []
    });

    // Increment total menu items count
    await Business.increment('total_menu_items', {
      where: { id: businessId }
    });

    res.status(201).json({
      message: 'Menu item created successfully',
      menuItem: formatMenuItem(menuItem)
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ==================
// GET ALL MENU ITEMS
// ==================
const getMenuItems = async (req, res) => {
  try {
    const businessId = req.businessId;
    const { menuId, isVeg, isAvailable, search } = req.query;

    const where = {
      business_id: businessId,
      is_active: true
    };

    // Filter by menu category
    if (menuId) where.menu_id = menuId;

    // Filter by veg/non-veg
    if (isVeg !== undefined) where.is_veg = isVeg === 'true';

    // Filter by availability
    if (isAvailable !== undefined) {
      where.is_available = isAvailable === 'true';
    }

    // Search by name
    if (search) {
      where.name = { [Op.like]: `%${search}%` };
    }

    const menuItems = await MenuItem.findAll({
      where,
      include: [{ model: Menu, as: 'menu', attributes: ['id', 'name'] }],
      order: [['display_order', 'ASC'], ['created_at', 'DESC']]
    });

    res.json(menuItems.map(formatMenuItem));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ==================
// GET MENU ITEMS BY CATEGORY
// ==================
const getMenuByCategory = async (req, res) => {
  try {
    const businessId = req.businessId;

    const menus = await Menu.findAll({
      where: { business_id: businessId, is_active: true },
      include: [
        {
          model: MenuItem,
          as: 'items',
          where: { is_active: true },
          required: false,
          order: [['display_order', 'ASC']]
        }
      ],
      order: [['display_order', 'ASC']]
    });

    // Format response
    const result = menus.map((menu) => ({
      id: menu.id,
      name: menu.name,
      description: menu.description,
      imageUrl: menu.image_url,
      displayOrder: menu.display_order,
      items: menu.items ? menu.items.map(formatMenuItem) : []
    }));

    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ==================
// GET SINGLE MENU ITEM
// ==================
const getMenuItemById = async (req, res) => {
  try {
    const menuItem = await MenuItem.findOne({
      where: {
        id: req.params.id,
        business_id: req.businessId,
        is_active: true
      },
      include: [{ model: Menu, as: 'menu', attributes: ['id', 'name'] }]
    });

    if (!menuItem) {
      return res.status(404).json({ error: 'Menu item not found' });
    }

    res.json(formatMenuItem(menuItem));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ==================
// UPDATE MENU ITEM
// ==================
const updateMenuItem = async (req, res) => {
  try {
    const menuItem = await MenuItem.findOne({
      where: {
        id: req.params.id,
        business_id: req.businessId
      }
    });

    if (!menuItem) {
      return res.status(404).json({ error: 'Menu item not found' });
    }

    const updates = {};

    if (req.body.name)                        updates.name = req.body.name;
    if (req.body.description !== undefined)   updates.description = req.body.description;
    if (req.body.price !== undefined)         updates.price = req.body.price;
    if (req.body.discountPrice !== undefined) updates.discount_price = req.body.discountPrice;
    if (req.body.imageUrl !== undefined)      updates.image_url = req.body.imageUrl;
    if (req.body.isVeg !== undefined)         updates.is_veg = req.body.isVeg;
    if (req.body.isAvailable !== undefined)   updates.is_available = req.body.isAvailable;
    if (req.body.spiceLevel !== undefined)    updates.spice_level = req.body.spiceLevel;
    if (req.body.preparationTime !== undefined) updates.preparation_time = req.body.preparationTime;
    if (req.body.calories !== undefined)      updates.calories = req.body.calories;
    if (req.body.allergens !== undefined)     updates.allergens = req.body.allergens;
    if (req.body.tags !== undefined)          updates.tags = req.body.tags;
    if (req.body.displayOrder !== undefined)  updates.display_order = req.body.displayOrder;

    await menuItem.update(updates);

    res.json({
      message: 'Menu item updated successfully',
      menuItem: formatMenuItem(menuItem)
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ==================
// TOGGLE AVAILABILITY
// ==================
const toggleAvailability = async (req, res) => {
  try {
    const menuItem = await MenuItem.findOne({
      where: {
        id: req.params.id,
        business_id: req.businessId
      }
    });

    if (!menuItem) {
      return res.status(404).json({ error: 'Menu item not found' });
    }

    // Flip availability
    await menuItem.update({ is_available: !menuItem.is_available });

    res.json({
      message: `Item is now ${menuItem.is_available ? 'available' : 'unavailable'}`,
      menuItem: formatMenuItem(menuItem)
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ==================
// DELETE MENU ITEM (Soft Delete)
// ==================
const deleteMenuItem = async (req, res) => {
  try {
    const menuItem = await MenuItem.findOne({
      where: {
        id: req.params.id,
        business_id: req.businessId
      }
    });

    if (!menuItem) {
      return res.status(404).json({ error: 'Menu item not found' });
    }

    // Soft delete
    await menuItem.update({ is_active: false });

    // Decrement total menu items count
    await Business.decrement('total_menu_items', {
      where: {
        id: req.businessId,
        total_menu_items: { [Op.gt]: 0 }
      }
    });

    res.json({ message: 'Menu item deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = {
  createMenuItem,
  getMenuItems,
  getMenuByCategory,
  getMenuItemById,
  updateMenuItem,
  toggleAvailability,
  deleteMenuItem
};