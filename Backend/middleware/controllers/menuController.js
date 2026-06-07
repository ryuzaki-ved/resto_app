const { Menu, MenuItem, Business, formatMenuItem } = require('../../models');
const { Op } = require('sequelize');

// ==================
// GET ALL MENUS (Categories)
// ==================
const getMenus = async (req, res) => {
  try {
    const menus = await Menu.findAll({
      where: {
        business_id: req.businessId,
        is_active: true
      },
      order: [['display_order', 'ASC']]
    });

    res.json(menus);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ==================
// CREATE MENU (Category)
// ==================
const createMenu = async (req, res) => {
  try {
    const { name, description, imageUrl, displayOrder } = req.body;

    // Check duplicate category name
    const existing = await Menu.findOne({
      where: {
        business_id: req.businessId,
        name: { [Op.like]: name },
        is_active: true
      }
    });

    if (existing) {
      return res.status(400).json({
        error: 'Menu category with this name already exists'
      });
    }

    const menu = await Menu.create({
      business_id: req.businessId,
      name,
      description: description || null,
      image_url: imageUrl || null,
      display_order: displayOrder || 0
    });

    res.status(201).json({
      message: 'Menu category created successfully',
      menu
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ==================
// GET SINGLE MENU
// ==================
const getMenuById = async (req, res) => {
  try {
    const menu = await Menu.findOne({
      where: {
        id: req.params.id,
        business_id: req.businessId,
        is_active: true
      },
      include: [
        {
          model: MenuItem,
          as: 'items',
          where: { is_active: true },
          required: false,
          order: [['display_order', 'ASC']]
        }
      ]
    });

    if (!menu) {
      return res.status(404).json({ error: 'Menu category not found' });
    }

    res.json({
      id: menu.id,
      name: menu.name,
      description: menu.description,
      imageUrl: menu.image_url,
      displayOrder: menu.display_order,
      items: menu.items ? menu.items.map(formatMenuItem) : []
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ==================
// UPDATE MENU (Category)
// ==================
const updateMenu = async (req, res) => {
  try {
    const menu = await Menu.findOne({
      where: {
        id: req.params.id,
        business_id: req.businessId
      }
    });

    if (!menu) {
      return res.status(404).json({ error: 'Menu category not found' });
    }

    const updates = {};
    if (req.body.name !== undefined)         updates.name = req.body.name;
    if (req.body.description !== undefined)  updates.description = req.body.description;
    if (req.body.imageUrl !== undefined)     updates.image_url = req.body.imageUrl;
    if (req.body.displayOrder !== undefined) updates.display_order = req.body.displayOrder;
    if (req.body.isActive !== undefined)     updates.is_active = req.body.isActive;

    await menu.update(updates);

    res.json({
      message: 'Menu category updated successfully',
      menu
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ==================
// DELETE MENU (Category)
// ==================
const deleteMenu = async (req, res) => {
  try {
    const menu = await Menu.findOne({
      where: {
        id: req.params.id,
        business_id: req.businessId
      }
    });

    if (!menu) {
      return res.status(404).json({ error: 'Menu category not found' });
    }

    // Check if menu has active items
    const activeItems = await MenuItem.count({
      where: {
        menu_id: menu.id,
        is_active: true
      }
    });

    if (activeItems > 0) {
      return res.status(400).json({
        error: `Cannot delete. This category has ${activeItems} active item(s). Please delete or move items first.`
      });
    }

    // Soft delete
    await menu.update({ is_active: false });

    res.json({ message: 'Menu category deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ==================
// REORDER MENUS
// ==================
const reorderMenus = async (req, res) => {
  try {
    const { orders } = req.body;
    // orders = [{ id: 1, displayOrder: 1 }, { id: 2, displayOrder: 2 }]

    if (!orders || !Array.isArray(orders)) {
      return res.status(400).json({ error: 'Orders array is required' });
    }

    // Update each menu display order
    for (const item of orders) {
      await Menu.update(
        { display_order: item.displayOrder },
        {
          where: {
            id: item.id,
            business_id: req.businessId
          }
        }
      );
    }

    res.json({ message: 'Menu categories reordered successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = {
  getMenus,
  createMenu,
  getMenuById,
  updateMenu,
  deleteMenu,
  reorderMenus
};