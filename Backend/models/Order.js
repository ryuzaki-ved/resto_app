const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Order = sequelize.define('Order', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  business_id: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  waiter_id: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  table_number: {
    type: DataTypes.STRING,
    allowNull: false
  },
  order_number: {
    type: DataTypes.STRING,
    unique: true,
    defaultValue: () => `ORD-${Date.now()}`
  },
  status: {
    type: DataTypes.ENUM(
      'pending',
      'confirmed',
      'preparing',
      'ready',
      'served',
      'cancelled',
      'billed'
    ),
    defaultValue: 'pending'
  },
  order_type: {
    type: DataTypes.ENUM('dine_in', 'takeaway'),
    defaultValue: 'dine_in'
  },
  subtotal: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0
  },
  tax: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0
  },
  discount: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0
  },
  total_amount: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0
  },
  special_instructions: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  payment_status: {
    type: DataTypes.ENUM('unpaid', 'paid'),
    defaultValue: 'unpaid'
  },
  payment_method: {
    type: DataTypes.ENUM('cash', 'card', 'upi'),
    allowNull: true
  },
  kitchen_notes: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  confirmed_at: {
    type: DataTypes.DATE,
    allowNull: true
  },
  preparing_at: {
    type: DataTypes.DATE,
    allowNull: true
  },
  ready_at: {
    type: DataTypes.DATE,
    allowNull: true
  },
  served_at: {
    type: DataTypes.DATE,
    allowNull: true
  },
  billed_at: {
    type: DataTypes.DATE,
    allowNull: true
  }
}, {
  tableName: 'orders',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

module.exports = Order;