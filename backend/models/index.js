const sequelize = require('../config/database');

// Import all models first (without associations)
const ProductLine = require('./ProductLine');
const Product = require('./Product');
const Office = require('./Office');
const Employee = require('./Employee');
const Customer = require('./Customer');
const Payment = require('./Payment');
const Order = require('./Order');
const OrderDetail = require('./OrderDetail');

// Set up associations
// ProductLine associations
Product.belongsTo(ProductLine, { foreignKey: 'productLine' });
ProductLine.hasMany(Product, { foreignKey: 'productLine' });

// Office associations
Employee.belongsTo(Office, { foreignKey: 'officeCode' });
Office.hasMany(Employee, { foreignKey: 'officeCode' });

// Employee associations (self-referential)
Employee.belongsTo(Employee, { as: 'Manager', foreignKey: 'reportsTo' });
Employee.hasMany(Employee, { as: 'Subordinates', foreignKey: 'reportsTo' });

// Customer associations
Customer.belongsTo(Employee, { as: 'SalesRep', foreignKey: 'salesRepEmployeeNumber' });
Employee.hasMany(Customer, { as: 'Customers', foreignKey: 'salesRepEmployeeNumber' });

// Payment associations
Payment.belongsTo(Customer, { foreignKey: 'customerNumber' });
Customer.hasMany(Payment, { foreignKey: 'customerNumber' });

// Order associations
Order.belongsTo(Customer, { foreignKey: 'customerNumber' });
Customer.hasMany(Order, { foreignKey: 'customerNumber' });

// OrderDetail associations
OrderDetail.belongsTo(Order, { foreignKey: 'orderNumber' });
Order.hasMany(OrderDetail, { foreignKey: 'orderNumber' });
OrderDetail.belongsTo(Product, { foreignKey: 'productCode' });
Product.hasMany(OrderDetail, { foreignKey: 'productCode' });

module.exports = {
  sequelize,
  ProductLine,
  Product,
  Office,
  Employee,
  Customer,
  Payment,
  Order,
  OrderDetail
};
