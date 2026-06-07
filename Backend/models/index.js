const User = require('./User');
const Business = require('./Business');
const Subscription = require('./Subscription');
const Payment = require('./Payment');
const Menu = require('./Menu');
const MenuItem = require('./MenuItem');
const Order = require('./Order');
const OrderItem = require('./OrderItem');

// ==================
// BUSINESS & USER
// ==================

// Business has many Users
Business.hasMany(User, { foreignKey: 'business_id', as: 'staff' });
User.belongsTo(Business, { foreignKey: 'business_id', as: 'business' });

// Business has one Owner (User)
Business.belongsTo(User, { foreignKey: 'owner_id', as: 'owner' });

// ==================
// SUBSCRIPTION
// ==================

// Business has one current Subscription
Business.belongsTo(Subscription, {
  foreignKey: 'current_subscription_id',
  as: 'currentSubscription'
});
Subscription.hasMany(Business, {
  foreignKey: 'current_subscription_id',
  as: 'businesses'
});

// ==================
// PAYMENT
// ==================

// Business has many Payments
Business.hasMany(Payment, { foreignKey: 'business_id', as: 'payments' });
Payment.belongsTo(Business, { foreignKey: 'business_id', as: 'business' });

// Payment belongs to Subscription
Payment.belongsTo(Subscription, {
  foreignKey: 'subscription_id',
  as: 'subscription'
});
Subscription.hasMany(Payment, {
  foreignKey: 'subscription_id',
  as: 'payments'
});

// ==================
// MENU
// ==================

// Business has many Menus (categories)
Business.hasMany(Menu, { foreignKey: 'business_id', as: 'menus' });
Menu.belongsTo(Business, { foreignKey: 'business_id', as: 'business' });

// Menu has many MenuItems
Menu.hasMany(MenuItem, { foreignKey: 'menu_id', as: 'items' });
MenuItem.belongsTo(Menu, { foreignKey: 'menu_id', as: 'menu' });

// Business has many MenuItems
Business.hasMany(MenuItem, { foreignKey: 'business_id', as: 'menuItems' });
MenuItem.belongsTo(Business, { foreignKey: 'business_id', as: 'business' });

// ==================
// ORDER
// ==================

// Business has many Orders
Business.hasMany(Order, { foreignKey: 'business_id', as: 'orders' });
Order.belongsTo(Business, { foreignKey: 'business_id', as: 'business' });

// Waiter (User) has many Orders
User.hasMany(Order, { foreignKey: 'waiter_id', as: 'orders' });
Order.belongsTo(User, { foreignKey: 'waiter_id', as: 'waiter' });

// Order has many OrderItems
Order.hasMany(OrderItem, { foreignKey: 'order_id', as: 'items' });
OrderItem.belongsTo(Order, { foreignKey: 'order_id', as: 'order' });

// OrderItem belongs to MenuItem
MenuItem.hasMany(OrderItem, { foreignKey: 'menu_item_id', as: 'orderItems' });
OrderItem.belongsTo(MenuItem, { foreignKey: 'menu_item_id', as: 'menuItem' });

// ==================
// FORMAT HELPERS
// ==================

const formatUser = (user) => {
  if (!user) return null;
  return {
    id: user.id,
    firstName: user.first_name,
    lastName: user.last_name,
    email: user.email,
    role: user.role,
    businessId: user.business_id,
    isActive: user.is_active,
    createdAt: user.created_at
  };
};

const formatBusiness = (business) => {
  if (!business) return null;
  return {
    id: business.id,
    businessName: business.business_name,
    email: business.email,
    phone: business.phone,
    address: business.address,
    city: business.city,
    state: business.state,
    zipCode: business.zip_code,
    ownerId: business.owner_id,
    theme: business.theme,
    isDemo: business.is_demo,
    totalUsers: business.total_users,
    totalMenuItems: business.total_menu_items,
    businessType: business.business_type,
    currentSubscription: business.currentSubscription
      ? formatSubscription(business.currentSubscription)
      : null,
    subscriptionStartDate: business.subscription_start_date,
    subscriptionEndDate: business.subscription_end_date,
    createdAt: business.created_at
  };
};

const formatSubscription = (subscription) => {
  if (!subscription) return null;
  return {
    id: subscription.id,
    name: subscription.name,
    description: subscription.description,
    price: parseFloat(subscription.price),
    discount: parseFloat(subscription.discount),
    durationDays: subscription.duration_days,
    features: subscription.features,
    packageType: subscription.package_type,
    isActive: subscription.is_active
  };
};

const formatMenuItem = (item) => {
  if (!item) return null;
  return {
    id: item.id,
    businessId: item.business_id,
    menuId: item.menu_id,
    name: item.name,
    description: item.description,
    price: parseFloat(item.price),
    discountPrice: item.discount_price
      ? parseFloat(item.discount_price)
      : null,
    imageUrl: item.image_url,
    isAvailable: item.is_available,
    isActive: item.is_active,
    isVeg: item.is_veg,
    spiceLevel: item.spice_level,
    preparationTime: item.preparation_time,
    calories: item.calories,
    allergens: item.allergens,
    tags: item.tags,
    displayOrder: item.display_order
  };
};

const formatOrder = (order) => {
  if (!order) return null;
  return {
    id: order.id,
    businessId: order.business_id,
    waiterId: order.waiter_id,
    tableNumber: order.table_number,
    orderNumber: order.order_number,
    status: order.status,
    orderType: order.order_type,
    subtotal: parseFloat(order.subtotal),
    tax: parseFloat(order.tax),
    discount: parseFloat(order.discount),
    totalAmount: parseFloat(order.total_amount),
    specialInstructions: order.special_instructions,
    paymentStatus: order.payment_status,
    paymentMethod: order.payment_method,
    kitchenNotes: order.kitchen_notes,
    waiter: order.waiter ? formatUser(order.waiter) : null,
    items: order.items ? order.items.map(formatOrderItem) : [],
    confirmedAt: order.confirmed_at,
    preparingAt: order.preparing_at,
    readyAt: order.ready_at,
    servedAt: order.served_at,
    billedAt: order.billed_at,
    createdAt: order.created_at
  };
};

const formatOrderItem = (item) => {
  if (!item) return null;
  return {
    id: item.id,
    orderId: item.order_id,
    menuItemId: item.menu_item_id,
    name: item.name,
    price: parseFloat(item.price),
    quantity: item.quantity,
    subtotal: parseFloat(item.subtotal),
    specialInstructions: item.special_instructions,
    status: item.status,
    isVeg: item.is_veg,
    kitchenNote: item.kitchen_note
  };
};

// ==================
// EXPORTS
// ==================

module.exports = {
  User,
  Business,
  Subscription,
  Payment,
  Menu,
  MenuItem,
  Order,
  OrderItem,
  formatUser,
  formatBusiness,
  formatSubscription,
  formatMenuItem,
  formatOrder,
  formatOrderItem
};