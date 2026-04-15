# ORM Refactoring Guide - Sequelize

## Overview
Your backend has been successfully refactored from raw MySQL queries to use **Sequelize ORM**. This provides better code organization, type safety, and maintainability.

## Project Structure

```
backend/
├── config/
│   └── database.js          # Sequelize configuration
├── models/
│   ├── index.js             # Export all models
│   ├── ProductLine.js       # ProductLine model
│   ├── Product.js           # Product model
│   ├── Office.js            # Office model
│   ├── Employee.js          # Employee model
│   ├── Customer.js          # Customer model
│   ├── Payment.js           # Payment model
│   ├── Order.js             # Order model
│   └── OrderDetail.js       # OrderDetail model
├── server.js                # Main application file
└── package.json             # Dependencies
```

## Key Changes

### 1. **Database Configuration**
**Before:**
```javascript
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || 'password123',
  database: process.env.DB_NAME || 'classicmodels'
});
```

**After:**
```javascript
// config/database.js
const sequelize = new Sequelize(
  process.env.DB_NAME || 'classicmodels',
  process.env.DB_USER || 'root',
  process.env.DB_PASSWORD || 'password123',
  { host: process.env.DB_HOST || 'localhost', dialect: 'mysql' }
);
```

### 2. **Model Definitions**
Each table now has a corresponding Sequelize model with proper field definitions and relationships.

**Example: Customer Model**
```javascript
const Customer = sequelize.define('Customer', {
  customerNumber: { type: DataTypes.INTEGER, primaryKey: true },
  customerName: { type: DataTypes.STRING(50), allowNull: false },
  phone: { type: DataTypes.STRING(50), allowNull: false },
  // ... other fields
}, { tableName: 'customers', timestamps: false });
```

### 3. **Route Refactoring**

**Before (Raw SQL):**
```javascript
app.get('/api/customers', async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM customers LIMIT 100');
  res.json(rows);
});
```

**After (Sequelize ORM):**
```javascript
app.get('/api/customers', async (req, res) => {
  const customers = await Customer.findAll({
    attributes: ['customerNumber', 'customerName', 'phone', 'city'],
    limit: 100
  });
  res.json(customers);
});
```

## Benefits of Using Sequelize

| Feature | Benefit |
|---------|---------|
| **Type Safety** | Defined field types prevent type errors |
| **Auto-escaping** | SQL injection protection built-in |
| **Relationships** | Easy to manage foreign keys & associations |
| **Validation** | Built-in field validation |
| **Migrations** | Database schema version control |
| **Readability** | Code is more explicit and maintainable |

## Common Sequelize Operations

### Find Operations
```javascript
// Find by primary key
const customer = await Customer.findByPk(123);

// Find with conditions
const { Op } = require('sequelize');
const customers = await Customer.findAll({
  where: { city: 'New York' }
});

// Find with operators
const customers = await Customer.findAll({
  where: { 
    creditLimit: { [Op.gt]: 50000 }  // greater than
  }
});

// Find with LIKE (partial match)
const products = await Product.findAll({
  where: {
    productName: { [Op.like]: '%laptop%' }
  }
});
```

### Count & Sum Operations
```javascript
// Count total records
const totalCustomers = await Customer.count();

// Sum a field
const totalRevenue = await Payment.sum('amount');

// Aggregate with grouping
const statusCounts = await Order.findAll({
  attributes: [
    'status',
    [sequelize.fn('COUNT', sequelize.col('*')), 'count']
  ],
  group: ['status']
});
```

### Complex Queries
For complex queries that are hard to express with Sequelize, use `sequelize.query()`:

```javascript
const { QueryTypes } = require('sequelize');

const results = await sequelize.query(`
  SELECT c.customerName, SUM(p.amount) as totalSpent
  FROM customers c
  JOIN payments p ON c.customerNumber = p.customerNumber
  GROUP BY c.customerNumber
  ORDER BY totalSpent DESC
`, { type: QueryTypes.SELECT });
```

## Running the Server

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Start the server:**
   ```bash
   npm start
   ```

3. **For development with auto-reload:**
   ```bash
   npm install -D nodemon
   # Then update package.json:
   # "start": "nodemon server.js"
   ```

## Environment Variables
Create a `.env` file in the backend directory:
```
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=password123
DB_NAME=classicmodels
PORT=3000
```

## Available API Endpoints

### Customers
- `GET /api/customers` - List all customers
- `GET /api/customers/:id` - Get customer details

### Products
- `GET /api/products` - List all products
- `GET /api/search/products?keyword=name` - Search products

### Reports
- `GET /api/reports/quick-stats` - Dashboard statistics
- `GET /api/reports/revenue` - Revenue by month/year
- `GET /api/reports/top-products` - Top 5 bestselling products
- `GET /api/reports/top-customers` - Top 5 VIP customers
- `GET /api/reports/inventory-alerts` - Low stock alerts
- `GET /api/reports/top-debtors` - Top debtor customers
- `GET /api/reports/overdue-orders` - Overdue orders
- `GET /api/reports/order-status` - Order status distribution
- `GET /api/reports/sales-by-office` - Revenue by office
- `GET /api/reports/debt-summary` - Total system debt

## Next Steps: Adding More Features

### Add a new endpoint with Sequelize:
```javascript
// Create new route
app.post('/api/customers', async (req, res) => {
  try {
    const customer = await Customer.create({
      customerNumber: req.body.customerNumber,
      customerName: req.body.customerName,
      phone: req.body.phone,
      city: req.body.city
      // ... other fields
    });
    res.status(201).json(customer);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
```

### Update an existing record:
```javascript
app.put('/api/customers/:id', async (req, res) => {
  try {
    const customer = await Customer.findByPk(req.params.id);
    await customer.update(req.body);
    res.json(customer);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
```

### Delete a record:
```javascript
app.delete('/api/customers/:id', async (req, res) => {
  try {
    const customer = await Customer.findByPk(req.params.id);
    await customer.destroy();
    res.json({ message: 'Deleted' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
```

## Troubleshooting

### Connection Issues
- Verify MySQL is running: `mysql -u root -p`
- Check credentials in `.env` file
- Ensure database exists: `CREATE DATABASE classicmodels;`

### Model Errors
- Check that table names match the database schema
- Verify field types correspond to actual database columns
- Ensure foreign key references are correct

### Query Performance
- Use `attributes` to select only needed columns
- Add `indexes` for frequently queried fields
- Use `limit` to prevent loading too much data

## Resources
- [Sequelize Documentation](https://sequelize.org/)
- [Express.js Guide](https://expressjs.com/)
- [MySQL to Sequelize Migration Guide](https://sequelize.org/docs/v6/core-concepts/model-basics/)
