const { Order, OrderItem, MenuItem, User, Business, Subscription, formatOrder } = require('../../models');
const { sequelize } = require('../../config/database');
const { Op } = require('sequelize');

// ==================
// CREATE ORDER (Waiter)
// ==================
const createOrder = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const {
      tableNumber,
      orderType,
      items,
      specialInstructions
    } = req.body;

    const businessId = req.businessId;
    const waiterId = req.userId;

    // Validate items
    if (!items || items.length === 0) {
      await t.rollback();
      return res.status(400).json({ error: 'Order must have at least one item' });
    }

    // Calculate totals
    let subtotal = 0;
    const orderItems = [];

    for (const item of items) {
      const menuItem = await MenuItem.findOne({
        where: {
          id: item.menuItemId,
          business_id: businessId,
          is_active: true,
          is_available: true
        }
      });

      if (!menuItem) {
        await t.rollback();
        return res.status(400).json({
          error: `Menu item not found or unavailable`
        });
      }

      const itemPrice = menuItem.discount_price || menuItem.price;
      const itemSubtotal = itemPrice * item.quantity;
      subtotal += itemSubtotal;

      orderItems.push({
        menu_item_id: menuItem.id,
        business_id: businessId,
        name: menuItem.name,
        price: itemPrice,
        quantity: item.quantity,
        subtotal: itemSubtotal,
        special_instructions: item.specialInstructions || null,
        is_veg: menuItem.is_veg
      });
    }

    // Calculate tax and total
    const taxRate = 0.09; // 9% GST
    const tax = parseFloat((subtotal * taxRate).toFixed(2));
    const totalAmount = parseFloat((subtotal + tax).toFixed(2));

    // Create Order
    const order = await Order.create(
      {
        business_id: businessId,
        waiter_id: waiterId,
        table_number: tableNumber,
        order_type: orderType || 'dine_in',
        special_instructions: specialInstructions,
        subtotal,
        tax,
        total_amount: totalAmount,
        status: 'pending'
      },
      { transaction: t }
    );

    // Create Order Items
    const createdItems = await OrderItem.bulkCreate(
      orderItems.map((item) => ({ ...item, order_id: order.id })),
      { transaction: t }
    );

    await t.commit();

    // Fetch complete order
    const completeOrder = await Order.findByPk(order.id, {
      include: [
        { model: OrderItem, as: 'items' },
        { model: User, as: 'waiter', attributes: ['id', 'first_name', 'last_name'] }
      ]
    });

    // Send real time notification to kitchen via socket
    req.io.to(`business_${businessId}`).emit('new_order', {
      message: '🔔 New Order Received!',
      order: formatOrder(completeOrder)
    });

    res.status(201).json({
      message: 'Order placed successfully',
      order: formatOrder(completeOrder)
    });
  } catch (error) {
    await t.rollback();
    res.status(500).json({ error: error.message });
  }
};

// ==================
// GET ALL ORDERS
// ==================
const getOrders = async (req, res) => {
  try {
    const businessId = req.businessId;
    const { status, date } = req.query;

    const where = { business_id: businessId };

    // Filter by status
    if (status) where.status = status;

    // Filter by date
    if (date) {
      const startDate = new Date(date);
      startDate.setHours(0, 0, 0, 0);
      const endDate = new Date(date);
      endDate.setHours(23, 59, 59, 999);
      where.created_at = { [Op.between]: [startDate, endDate] };
    }

    const orders = await Order.findAll({
      where,
      include: [
        { model: OrderItem, as: 'items' },
        {
          model: User,
          as: 'waiter',
          attributes: ['id', 'first_name', 'last_name']
        }
      ],
      order: [['created_at', 'DESC']]
    });

    res.json(orders.map(formatOrder));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ==================
// GET SINGLE ORDER
// ==================
const getOrderById = async (req, res) => {
  try {
    const order = await Order.findOne({
      where: {
        id: req.params.id,
        business_id: req.businessId
      },
      include: [
        { model: OrderItem, as: 'items' },
        {
          model: User,
          as: 'waiter',
          attributes: ['id', 'first_name', 'last_name']
        }
      ]
    });

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    res.json(formatOrder(order));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ==================
// UPDATE ORDER STATUS (Kitchen)
// ==================
const updateOrderStatus = async (req, res) => {
  try {
    const { status, kitchenNotes } = req.body;
    const businessId = req.businessId;

    const validStatuses = [
      'confirmed',
      'preparing',
      'ready',
      'served',
      'cancelled'
    ];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const order = await Order.findOne({
      where: { id: req.params.id, business_id: businessId },
      include: [{ model: OrderItem, as: 'items' }]
    });

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    // Build update object
    const updates = { status };
    if (kitchenNotes) updates.kitchen_notes = kitchenNotes;

    // Set timestamps based on status
    if (status === 'confirmed') updates.confirmed_at = new Date();
    if (status === 'preparing') updates.preparing_at = new Date();
    if (status === 'ready')     updates.ready_at = new Date();
    if (status === 'served')    updates.served_at = new Date();

    await order.update(updates);

    // Fetch updated order
    const updatedOrder = await Order.findByPk(order.id, {
      include: [
        { model: OrderItem, as: 'items' },
        {
          model: User,
          as: 'waiter',
          attributes: ['id', 'first_name', 'last_name']
        }
      ]
    });

    // Real time notifications via Socket.io
    if (status === 'ready') {
      // Notify Admin that order is ready
      req.io.to(`business_${businessId}`).emit('order_ready', {
        message: `🍽️ Order #${order.order_number} is Ready!`,
        order: formatOrder(updatedOrder)
      });
    }

    if (status === 'confirmed' || status === 'preparing') {
      // Notify Waiter about order status
      req.io.to(`business_${businessId}`).emit('order_status_updated', {
        message: `Order #${order.order_number} is now ${status}`,
        order: formatOrder(updatedOrder)
      });
    }

    if (status === 'cancelled') {
      // Notify everyone about cancellation
      req.io.to(`business_${businessId}`).emit('order_cancelled', {
        message: `❌ Order #${order.order_number} has been cancelled`,
        order: formatOrder(updatedOrder)
      });
    }

    res.json({
      message: `Order status updated to ${status}`,
      order: formatOrder(updatedOrder)
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ==================
// GENERATE BILL (Admin)
// ==================
const generateBill = async (req, res) => {
  try {
    const { paymentMethod, discount } = req.body;
    const businessId = req.businessId;

    const order = await Order.findOne({
      where: {
        id: req.params.id,
        business_id: businessId
      },
      include: [
        { model: OrderItem, as: 'items' },
        {
          model: User,
          as: 'waiter',
          attributes: ['id', 'first_name', 'last_name']
        }
      ]
    });

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    if (order.status !== 'served' && order.status !== 'ready') {
      return res.status(400).json({
        error: 'Order must be served or ready before generating bill'
      });
    }

    if (order.payment_status === 'paid') {
      return res.status(400).json({ error: 'Bill already generated' });
    }

    // Apply discount if provided
    const discountAmount = discount || 0;
    const finalAmount = parseFloat(
      (order.total_amount - discountAmount).toFixed(2)
    );

    await order.update({
      status: 'billed',
      payment_status: 'paid',
      payment_method: paymentMethod,
      discount: discountAmount,
      total_amount: finalAmount,
      billed_at: new Date()
    });

    // Fetch final order
    const billedOrder = await Order.findByPk(order.id, {
      include: [
        { model: OrderItem, as: 'items' },
        {
          model: User,
          as: 'waiter',
          attributes: ['id', 'first_name', 'last_name']
        }
      ]
    });

    // Notify everyone bill is generated
    req.io.to(`business_${businessId}`).emit('bill_generated', {
      message: `💰 Bill generated for Order #${order.order_number}`,
      order: formatOrder(billedOrder)
    });

    res.json({
      message: 'Bill generated successfully',
      order: formatOrder(billedOrder),
      bill: {
        orderNumber: order.order_number,
        tableNumber: order.table_number,
        items: billedOrder.items,
        subtotal: parseFloat(order.subtotal),
        tax: parseFloat(order.tax),
        discount: discountAmount,
        totalAmount: finalAmount,
        paymentMethod,
        billedAt: billedOrder.billed_at
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ==================
// GET KITCHEN ORDERS
// ==================
const getKitchenOrders = async (req, res) => {
  try {
    const businessId = req.businessId;

    const orders = await Order.findAll({
      where: {
        business_id: businessId,
        status: {
          [Op.in]: ['pending', 'confirmed', 'preparing']
        }
      },
      include: [
        { model: OrderItem, as: 'items' },
        {
          model: User,
          as: 'waiter',
          attributes: ['id', 'first_name', 'last_name']
        }
      ],
      order: [['created_at', 'ASC']]
    });

    res.json(orders.map(formatOrder));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ==================
// GET KITCHEN HISTORY
// ==================
const getKitchenHistory = async (req, res) => {
  try {
    const businessId = req.businessId;
    const { date } = req.query;

    const where = {
      business_id: businessId,
      status: {
        [Op.in]: ['ready', 'served', 'billed']
      }
    };

    // Filter by date
    if (date) {
      const startDate = new Date(date);
      startDate.setHours(0, 0, 0, 0);
      const endDate = new Date(date);
      endDate.setHours(23, 59, 59, 999);
      where.created_at = { [Op.between]: [startDate, endDate] };
    }

    const orders = await Order.findAll({
      where,
      include: [
        { model: OrderItem, as: 'items' },
        {
          model: User,
          as: 'waiter',
          attributes: ['id', 'first_name', 'last_name']
        }
      ],
      order: [['ready_at', 'DESC']]
    });

    res.json(orders.map(formatOrder));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ==================
// GET ORDER HISTORY (Admin only)
// ==================
const getOrderHistory = async (req, res) => {
  try {
    const businessId = req.businessId;
    const { startDate, endDate, status, paymentStatus } = req.query;

    const where = { business_id: businessId };

    if (status) where.status = status;
    if (paymentStatus) where.payment_status = paymentStatus;

    if (startDate && endDate) {
      const start = new Date(startDate);
      start.setHours(0, 0, 0, 0);
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      where.created_at = { [Op.between]: [start, end] };
    }

    const orders = await Order.findAll({
      where,
      include: [
        { model: OrderItem, as: 'items' },
        {
          model: User,
          as: 'waiter',
          attributes: ['id', 'first_name', 'last_name']
        }
      ],
      order: [['created_at', 'DESC']]
    });

    // Calculate summary
    const summary = {
      totalOrders: orders.length,
      totalRevenue: orders
        .filter((o) => o.payment_status === 'paid')
        .reduce((sum, o) => sum + parseFloat(o.total_amount), 0)
        .toFixed(2),
      paidOrders: orders.filter((o) => o.payment_status === 'paid').length,
      unpaidOrders: orders.filter((o) => o.payment_status === 'unpaid').length,
      cancelledOrders: orders.filter((o) => o.status === 'cancelled').length
    };

    res.json({
      summary,
      orders: orders.map(formatOrder)
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = {
  createOrder,
  getOrders,
  getOrderById,
  updateOrderStatus,
  generateBill,
  getKitchenOrders,
  getKitchenHistory,
  getOrderHistory
};