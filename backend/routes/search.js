const express = require('express');
const { Op } = require('sequelize');
const { Product } = require('../models');

const router = express.Router();

router.get('/products', async (req, res) => {
  try {
    const keyword = req.query.keyword || '';
    const products = await Product.findAll({
      where: {
        [Op.or]: [
          { productName: { [Op.like]: `%${keyword}%` } },
          { productLine: { [Op.like]: `%${keyword}%` } }
        ]
      },
      attributes: ['productCode', 'productName', 'productLine', 'quantityInStock', 'buyPrice']
    });
    res.json(products);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Lỗi khi tìm kiếm sản phẩm' });
  }
});

module.exports = router;
