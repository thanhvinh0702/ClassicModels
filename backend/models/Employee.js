const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Employee = sequelize.define('Employee', {
  employeeNumber: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    allowNull: false
  },
  lastName: {
    type: DataTypes.STRING(50),
    allowNull: false
  },
  firstName: {
    type: DataTypes.STRING(50),
    allowNull: false
  },
  extension: {
    type: DataTypes.STRING(10),
    allowNull: false
  },
  email: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  officeCode: {
    type: DataTypes.STRING(10),
    allowNull: false
  },
  reportsTo: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'employees',
      key: 'employeeNumber'
    }
  },
  jobTitle: {
    type: DataTypes.STRING(50),
    allowNull: false
  }
}, {
  tableName: 'employees',
  timestamps: false
});

module.exports = Employee;
