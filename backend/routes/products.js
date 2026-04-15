const express = require('express');
const { Product } = require('../models');

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const products = await Product.findAll({
      attributes: ['productCode', 'productName', 'productLine', 'quantityInStock'],
      limit: 100
    });
    res.json(products);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Lỗi khi truy vấn dữ liệu' });
  }
});

module.exports = router;
