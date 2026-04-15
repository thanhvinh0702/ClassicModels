const express = require('express');
const cors = require('cors');
const { sequelize } = require('./models');
const apiRoutes = require('./routes');

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// ==========================================
// DATABASE CONNECTION
// ==========================================

sequelize.authenticate()
  .then(() => {
    console.log('✓ Kết nối cơ sở dữ liệu thành công');
  })
  .catch(err => {
    console.error('✗ Lỗi kết nối database:', err);
  });

app.use('/api', apiRoutes);

app.get('/', (req, res) => {
  res.json({ message: 'Backend đang hoạt động tốt!' });
});

app.listen(port, () => {
  console.log(`Server đang chạy tại http://localhost:${port}`);
});