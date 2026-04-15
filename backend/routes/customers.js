const express = require('express');
const { Customer } = require('../models');

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const customers = await Customer.findAll({
      attributes: ['customerNumber', 'customerName', 'phone', 'city'],
      limit: 100
    });
    res.json(customers);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Lỗi khi truy vấn dữ liệu' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const customer = await Customer.findByPk(req.params.id);
    if (!customer) {
      return res.status(404).json({ message: 'Không tìm thấy khách hàng' });
    }
    res.json(customer);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Lỗi khi truy vấn dữ liệu' });
  }
});

module.exports = router;
