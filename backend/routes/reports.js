const express = require('express');
const { Op, fn, col, literal } = require('sequelize');
const { sequelize, Product, Customer, Payment, Order, OrderDetail, Employee, Office } = require('../models');

const router = express.Router();

router.get('/revenue', async (req, res) => {
  try {
    const revenues = await Payment.findAll({
      attributes: [
        [fn('YEAR', col('paymentDate')), 'year'],
        [fn('MONTH', col('paymentDate')), 'month'],
        [fn('SUM', col('amount')), 'totalRevenue']
      ],
      group: [
        fn('YEAR', col('paymentDate')),
        fn('MONTH', col('paymentDate'))
      ],
      order: [
        [fn('YEAR', col('paymentDate')), 'DESC'],
        [fn('MONTH', col('paymentDate')), 'DESC']
      ],
      raw: true
    });
    res.json(revenues);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Lỗi khi thống kê doanh thu' });
  }
});

router.get('/top-products', async (req, res) => {
  try {
    const topProducts = await Product.findAll({
      attributes: [
        'productCode',
        'productName',
        [fn('SUM', col('OrderDetails.quantityOrdered')), 'totalSold'],
        [fn('SUM', literal('OrderDetails.quantityOrdered * OrderDetails.priceEach')), 'totalRevenue']
      ],
      include: [{
        model: OrderDetail,
        attributes: []
      }],
      group: ['Product.productCode'],
      subQuery: false,
      order: [[fn('SUM', col('OrderDetails.quantityOrdered')), 'DESC']],
      limit: 5,
      raw: true
    });
    res.json(topProducts);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Lỗi khi lấy top sản phẩm' });
  }
});

router.get('/order-status', async (req, res) => {
  try {
    const statuses = await Order.findAll({
      attributes: [
        'status',
        [fn('COUNT', col('*')), 'count']
      ],
      group: ['status'],
      raw: true
    });
    res.json(statuses);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Lỗi khi thống kê đơn hàng' });
  }
});

router.get('/quick-stats', async (req, res) => {
  try {
    const [
      totalRevenue,
      totalOrders,
      totalCustomers,
      totalProducts
    ] = await Promise.all([
      Payment.sum('amount'),
      Order.count(),
      Customer.count(),
      Product.count()
    ]);
    res.json({
      totalRevenue: totalRevenue || 0,
      totalOrders: totalOrders || 0,
      totalCustomers: totalCustomers || 0,
      totalProducts: totalProducts || 0
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Lỗi khi lấy số liệu thống kê' });
  }
});

router.get('/inventory-alerts', async (req, res) => {
  try {
    const products = await Product.findAll({
      where: {
        quantityInStock: { [Op.lt]: 1000 }
      },
      attributes: ['productCode', 'productName', 'quantityInStock'],
      order: [['quantityInStock', 'ASC']]
    });
    res.json(products);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

router.get('/top-customers', async (req, res) => {
  try {
    const topCustomers = await Customer.findAll({
      attributes: [
        'customerName',
        'city',
        [fn('SUM', col('Payments.amount')), 'totalSpent']
      ],
      include: [{
        model: Payment,
        attributes: []
      }],
      group: ['Customer.customerNumber'],
      subQuery: false,
      order: [[fn('SUM', col('Payments.amount')), 'DESC']],
      limit: 5,
      raw: true
    });
    res.json(topCustomers);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

router.get('/sales-by-office', async (req, res) => {
  try {
    const salesByOffice = await Order.findAll({
      attributes: [
        [col('Customer->SalesRep->Office.city'), 'officeCity'],
        [fn('SUM', literal('OrderDetails.quantityOrdered * OrderDetails.priceEach')), 'revenue']
      ],
      include: [{
        model: Customer,
        attributes: [],
        include: [{
          model: Employee,
          as: 'SalesRep',
          attributes: [],
          include: [{
            model: Office,
            attributes: []
          }]
        }]
      }, {
        model: OrderDetail,
        attributes: []
      }],
      group: [col('Customer->SalesRep->Office.officeCode')],
      subQuery: false,
      raw: true
    });
    res.json(salesByOffice);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

router.get('/top-debtors', async (req, res) => {
  try {
    const orderTotals = await OrderDetail.findAll({
      attributes: [
        [col('Order.customerNumber'), 'customerNumber'],
        [fn('SUM', literal('quantityOrdered * priceEach')), 'totalOrdered']
      ],
      include: [{
        model: Order,
        attributes: [],
        where: {
          status: { [Op.ne]: 'Cancelled' }
        }
      }],
      group: ['Order.customerNumber'],
      raw: true
    });

    const paymentTotals = await Payment.findAll({
      attributes: [
        'customerNumber',
        [fn('SUM', col('amount')), 'totalPaid']
      ],
      group: ['customerNumber'],
      raw: true
    });

    const customerMap = new Map();
    const customerIds = orderTotals.map(item => item.customerNumber);

    if (customerIds.length > 0) {
      const customers = await Customer.findAll({
        where: { customerNumber: customerIds },
        attributes: ['customerNumber', 'customerName', 'phone'],
        raw: true
      });
      customers.forEach(customer => customerMap.set(customer.customerNumber, customer));
    }

    const paymentMap = new Map(paymentTotals.map(item => [item.customerNumber, Number(item.totalPaid)]));

    const debtors = orderTotals
      .map(item => {
        const totalOrdered = Number(item.totalOrdered || 0);
        const totalPaid = paymentMap.get(item.customerNumber) || 0;
        const remainingDebt = totalOrdered - totalPaid;
        const customer = customerMap.get(item.customerNumber) || {};

        return {
          customerNumber: item.customerNumber,
          customerName: customer.customerName || null,
          phone: customer.phone || null,
          totalOrdered,
          totalPaid,
          remainingDebt
        };
      })
      .filter(item => item.remainingDebt > 0)
      .sort((a, b) => b.remainingDebt - a.remainingDebt)
      .slice(0, 10);

    res.json(debtors);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

router.get('/overdue-orders', async (req, res) => {
  try {
    const { Op } = require('sequelize');
    const overdueOrders = await Order.findAll({
      attributes: [
        'orderNumber',
        'orderDate',
        'requiredDate',
        'status',
        'customerNumber',
        [literal('DATEDIFF(CURDATE(), requiredDate)'), 'daysOverdue']
      ],
      where: {
        status: { [Op.notIn]: ['Shipped', 'Resolved', 'Cancelled'] },
        requiredDate: { [Op.lt]: literal('CURDATE()') }
      },
      order: [[literal('daysOverdue'), 'DESC']],
      raw: true
    });
    res.json(overdueOrders);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

router.get('/debt-summary', async (req, res) => {
  try {
    const orderTotalResult = await OrderDetail.findAll({
      attributes: [[fn('SUM', literal('quantityOrdered * priceEach')), 'totalOrdered']],
      include: [{
        model: Order,
        attributes: [],
        where: {
          status: { [Op.ne]: 'Cancelled' }
        }
      }],
      raw: true
    });

    const totalOrdered = Number(orderTotalResult[0]?.totalOrdered || 0);
    const totalPaid = Number(await Payment.sum('amount') || 0);

    res.json({ totalSystemDebt: totalOrdered - totalPaid });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

router.get('/pivot-data', async (req, res) => {
  try {
    const pivotData = await OrderDetail.findAll({
      attributes: [
        [col('Order.orderDate'), 'orderDate'],
        [col('Order.status'), 'orderStatus'],
        [col('Order.Customer.customerName'), 'customerName'],
        [col('Order.Customer.city'), 'customerCity'],
        [col('Order.Customer.country'), 'customerCountry'],
        [col('Product.productName'), 'productName'],
        [col('Product.productLine'), 'productLine'],
        'quantityOrdered',
        'priceEach',
        [literal('quantityOrdered * priceEach'), 'totalAmount']
      ],
      include: [{
        model: Order,
        attributes: [],
        include: [{
          model: Customer,
          attributes: []
        }]
      }, {
        model: Product,
        attributes: []
      }],
      where: {
        [Op.and]: [
          literal('Order.status != "Cancelled"'),
          literal('Order.orderDate IS NOT NULL')
        ]
      },
      raw: true
    });
    res.json(pivotData);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Lỗi khi lấy dữ liệu pivot' });
  }
});

module.exports = router;
