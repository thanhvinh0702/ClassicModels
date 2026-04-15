# Sequelize Quick Reference

## Setup & Initialization

```javascript
// Import models
const { sequelize, Customer, Product, Order, Payment } = require('./models');

// Connect to database
sequelize.authenticate()
  .then(() => console.log('Connected'))
  .catch(err => console.error('Connection failed:', err));
```

## CRUD Operations

### CREATE
```javascript
// Create single record
const customer = await Customer.create({
  customerNumber: 1001,
  customerName: 'Acme Corp',
  phone: '555-1234',
  city: 'Boston'
});

// Create multiple records
const customers = await Customer.bulkCreate([
  { customerNumber: 1002, customerName: 'Beta Inc', phone: '555-5678', city: 'NYC' },
  { customerNumber: 1003, customerName: 'Gamma LLC', phone: '555-9012', city: 'LA' }
]);
```

### READ
```javascript
// Find by primary key
const customer = await Customer.findByPk(1001);

// Find one matching condition
const customer = await Customer.findOne({
  where: { customerName: 'Acme Corp' }
});

// Find all
const customers = await Customer.findAll();

// Find with conditions
const customers = await Customer.findAll({
  where: { city: 'Boston' }
});

// Find with LIMIT and OFFSET
const customers = await Customer.findAll({
  limit: 10,
  offset: 20
});

// Find with sorting
const customers = await Customer.findAll({
  order: [['customerName', 'ASC']]
});

// Find with scoped attributes
const customers = await Customer.findAll({
  attributes: ['customerNumber', 'customerName']
});
```

### UPDATE
```javascript
// Update by finding and modifying
const customer = await Customer.findByPk(1001);
await customer.update({
  city: 'New York',
  phone: '555-4321'
});

// Update multiple records
await Customer.update(
  { city: 'Boston' },
  { where: { state: 'MA' } }
);
```

### DELETE
```javascript
// Delete by finding
const customer = await Customer.findByPk(1001);
await customer.destroy();

// Delete multiple
await Customer.destroy({
  where: { city: 'Boston' }
});
```

## Query Operations

### Filtering (WHERE Clause)

```javascript
const { Op } = require('sequelize');

// Equal
where: { city: 'Boston' }

// Not equal
where: { city: { [Op.ne]: 'Boston' } }

// Greater than / Less than
where: { creditLimit: { [Op.gt]: 50000 } }        // >
where: { creditLimit: { [Op.gte]: 50000 } }       // >=
where: { creditLimit: { [Op.lt]: 50000 } }        // <
where: { creditLimit: { [Op.lte]: 50000 } }       // <=

// LIKE searches
where: { customerName: { [Op.like]: '%Acme%' } }

// IN list
where: { city: { [Op.in]: ['Boston', 'NYC', 'LA'] } }

// NOT IN list
where: { city: { [Op.notIn]: ['Boston', 'NYC'] } }

// Between
where: { creditLimit: { [Op.between]: [10000, 50000] } }

// OR condition
where: { [Op.or]: [
  { city: 'Boston' },
  { city: 'NYC' }
]}

// AND condition (implicit by default)
where: {
  city: 'Boston',
  country: 'USA'
}

// Complex AND + OR
where: { [Op.and]: [
  { [Op.or]: [{ city: 'Boston' }, { city: 'NYC' }] },
  { country: 'USA' }
]}
```

### Aggregations

```javascript
// Count
const count = await Customer.count();
const count = await Customer.count({
  where: { city: 'Boston' }
});

// Sum
const total = await Payment.sum('amount');
const total = await Payment.sum('amount', {
  where: { /* conditions */ }
});

// Min / Max / Avg
const min = await Product.min('buyPrice');
const max = await Product.max('MSRP');
const avg = await Payment.sequelize.fn('AVG', 'amount');

// Group By with aggregation
const results = await Order.findAll({
  attributes: [
    'status',
    [sequelize.fn('COUNT', sequelize.col('*')), 'count']
  ],
  group: ['status'],
  raw: true
});
```

## Sorting & Limiting

```javascript
// Order by single column
order: [['customerName', 'ASC']]
order: [['customerName', 'DESC']]

// Order by multiple columns  
order: [
  ['city', 'ASC'],
  ['customerName', 'ASC']
]

// Limit and Offset
limit: 10                  // Get 10 records
offset: 20                 // Skip first 20
// Equivalent to SQL: LIMIT 10 OFFSET 20

// Combining
findAll({
  order: [['createdAt', 'DESC']],
  limit: 10,
  offset: 0
})
```

## Raw Queries (for complex SQL)

```javascript
const { QueryTypes } = require('sequelize');

// SELECT query
const results = await sequelize.query(
  `SELECT c.customerName, SUM(p.amount) as totalSpent
   FROM customers c
   JOIN payments p ON c.customerNumber = p.customerNumber
   GROUP BY c.customerNumber
   ORDER BY totalSpent DESC
   LIMIT 5`,
  { type: QueryTypes.SELECT }
);

// INSERT query
await sequelize.query(
  'INSERT INTO customers VALUES (?, ?, ?)',
  {
    replacements: [1234, 'New Corp', 'Boston'],
    type: QueryTypes.INSERT
  }
);

// Raw query with model mapping
const customers = await sequelize.query(
  'SELECT * FROM customers WHERE city = ?',
  {
    replacements: ['Boston'],
    type: QueryTypes.SELECT,
    model: Customer
  }
);
```

## Common Patterns

### Find or Create
```javascript
const [customer, created] = await Customer.findOrCreate({
  where: { customerNumber: 1001 },
  defaults: { customerName: 'New Corp', city: 'Boston' }
});

if (created) console.log('New record created');
else console.log('Record already exists');
```

### Find and Count
```javascript
const { count, rows } = await Customer.findAndCountAll({
  where: { city: 'Boston' },
  limit: 10,
  offset: 0
});

console.log(`Total: ${count}, Page records: ${rows.length}`);
```

### Error Handling
```javascript
try {
  const customer = await Customer.create({
    customerNumber: 1001,
    customerName: 'Test'
  });
} catch (error) {
  if (error.name === 'SequelizeUniqueConstraintError') {
    console.log('Duplicate primary key');
  } else if (error.name === 'SequelizeValidationError') {
    console.log('Validation failed:', error.errors);
  } else {
    console.log('Other error:', error.message);
  }
}
```

### Pagination Helper
```javascript
async function paginate(model, page = 1, pageSize = 10) {
  const offset = (page - 1) * pageSize;
  const { count, rows } = await model.findAndCountAll({
    limit: pageSize,
    offset
  });
  
  return {
    data: rows,
    pagination: {
      total: count,
      pageSize,
      currentPage: page,
      totalPages: Math.ceil(count / pageSize)
    }
  };
}

// Usage
const result = await paginate(Customer, 2, 20);
```

## Operators Reference

| SQL | Sequelize | Code |
|-----|-----------|------|
| = | Equal | `{ [Op.eq]: value }` |
| != | Not Equal | `{ [Op.ne]: value }` |
| > | Greater | `{ [Op.gt]: value }` |
| >= | Greater or Equal | `{ [Op.gte]: value }` |
| < | Less | `{ [Op.lt]: value }` |
| <= | Less or Equal | `{ [Op.lte]: value }` |
| LIKE | Contains | `{ [Op.like]: '%text%' }` |
| IN (...) | In List | `{ [Op.in]: [v1, v2] }` |
| NOT IN | Not In List | `{ [Op.notIn]: [v1, v2] }` |
| BETWEEN | Range | `{ [Op.between]: [v1, v2] }` |
| OR | Or Condition | `{ [Op.or]: [...] }` |
| AND | And Condition | `{ [Op.and]: [...] }` |

## Tips & Tricks

1. **Always use `.catch()` or try/catch** - Database operations can fail
2. **Use attributes to limit columns** - Improves performance
3. **Avoid N+1 queries** - Use `include` for related data (requires associations)
4. **Use transactions for multi-step operations**:
   ```javascript
   const t = await sequelize.transaction();
   try {
     await Customer.create({...}, { transaction: t });
     await Payment.create({...}, { transaction: t });
     await t.commit();
   } catch(err) {
     await t.rollback();
   }
   ```
5. **Enable logging during development**:
   ```javascript
   logging: console.log  // in Sequelize config
   ```

## Resources
- Full docs: https://sequelize.org/docs/
- API reference: https://sequelize.org/api/v6/
- GitHub: https://github.com/sequelize/sequelize
