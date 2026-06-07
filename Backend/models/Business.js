const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Business = sequelize.define('Business', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  business_name: {
    type: DataTypes.STRING,
    allowNull: false
  },
  email: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true
  },
  phone: {
    type: DataTypes.STRING,
    allowNull: true
  },
  address: {
    type: DataTypes.STRING,
    allowNull: true
  },
  city: {
    type: DataTypes.STRING,
    allowNull: true
  },
  state: {
    type: DataTypes.STRING,
    allowNull: true
  },
  zip_code: {
    type: DataTypes.STRING,
    allowNull: true
  },
  owner_id: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  current_subscription_id: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  subscription_start_date: {
    type: DataTypes.DATE,
    allowNull: true
  },
  subscription_end_date: {
    type: DataTypes.DATE,
    allowNull: true
  },
  is_demo: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },

// ------------ starts at 0, increases when staff added ------------------

  total_users: {     
    type: DataTypes.INTEGER,
    defaultValue: 0
  },

// -------------starts at 0, increases when menu items added -----------------
  total_menu_items: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  },
  theme: {
    type: DataTypes.JSON,
    defaultValue: {
      backgroundColor: '#FFF8F0',
      primaryColor: '#4A0E0E',
      accentColor: '#D4AF37'
    }
  },
  business_type: {
    type: DataTypes.STRING,
    allowNull: true
  }
}, {
  tableName: 'businesses',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

module.exports = Business;