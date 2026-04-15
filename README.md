# 🚀 ClassicModels ERP Dashboard

Hệ thống quản trị và phân tích dữ liệu doanh nghiệp dựa trên mẫu cơ sở dữ liệu **ClassicModels**. Ứng dụng bao gồm Dashboard thống kê doanh thu, quản lý tồn kho, khách hàng VIP và theo dõi công nợ.

---

## 🛠 Hướng dẫn triển khai nhanh (Quick Start)

Làm theo các bước dưới đây để khởi chạy toàn bộ hệ thống trên máy cục bộ.

### 1. Khởi tạo Cơ sở dữ liệu (Docker)
Sử dụng Docker để build image MySQL tùy chỉnh và chạy container database.

```bash
# Build image MySQL với dữ liệu classicmodels
docker build -t mysql-classicmodels .

# Khởi chạy database container ở chế độ background
docker compose up -d
```

### 2. Khởi chạy Backend (Node.js API)
Mở một terminal mới và thực hiện các lệnh sau:
```bash
# Di chuyển vào thư mục backend
cd ./backend

# Cài đặt các thư viện phụ thuộc
npm install

# Khởi chạy server API (mặc định tại port 3000)
npm start
```
### 3.Khởi chạy Frontend (React Dashboard)
Mở một terminal khác và thực hiện các lệnh sau:
```bash
# Di chuyển vào thư mục frontend
cd ./frontend

# Cài đặt các thư viện phụ thuộc
npm install

# Khởi chạy giao diện người dùng (mặc định tại port 3001)
npm start
```