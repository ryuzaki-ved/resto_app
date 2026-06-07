const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Subscription = sequelize.define('Subscription', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  price: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 0
  },
  discount: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0
  },
  duration_days: {
    type: DataTypes.INTEGER,
    defaultValue: 30
  },
  features: {
    type: DataTypes.JSON,
    defaultValue: {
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
  is_active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  },
  package_type: {
    type: DataTypes.ENUM('A', 'B', 'C'),
    allowNull: false
  }
}, {
  tableName: 'subscriptions',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

module.exports = Subscription;