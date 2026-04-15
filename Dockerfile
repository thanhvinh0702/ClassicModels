FROM mysql:8.0

ENV MYSQL_DATABASE=classicmodels
ENV MYSQL_ROOT_PASSWORD=password123

# Mọi file .sql trong thư mục này sẽ tự động được thực thi khi container khởi chạy lần đầu
COPY ./mysqlsampledatabase.sql /docker-entrypoint-initdb.d/

EXPOSE 3306