# 🍔 Food Delivery Microservices & Observability System MVP

Chào mừng bạn đến với mô hình mẫu hệ thống Đặt đồ ăn online (Food Delivery) được thiết kế theo kiến trúc **Microservices** kết hợp hệ thống giám sát hiệu năng toàn diện (**Full Observability Stack**): **Prometheus, Grafana, Loki, Promtail, và Jaeger**.

Hệ thống được thiết kế để chạy tự động và đóng gói hoàn toàn trong Docker Compose.

---

## 🏗️ 1. Sơ Đồ Kiến Trúc Thư Mục Hệ Thống
```text
├── docker-compose.yml              # Quản lý khởi động toàn chuỗi container (Databases, Broker, Services)
├── README.md                       # Tài liệu hướng dẫn sử dụng và kiểm thử (File này)
├── prometheus/
│   └── prometheus.yml              # Cấu hình scraping metrics từ Actuator các JVM Spring Boot
├── promtail/
│   └── promtail-config.yml         # Gom log từ các container Docker đẩy về Grafana Loki
├── grafana/
│   └── provisioning/
│       ├── datasources/
│       │   └── datasources.yml     # Khởi tạo tự động kết nối Prometheus, Loki, Jaeger
│       └── dashboards/
│           ├── dashboards.yml      # Tự động tải danh sách dashboard
│           └── files/
│               └── jvm-dashboard.json # Grafana JSON template chính thức theo dõi JVM và HTTP requests
├── order-service/                  # Tiếp nhận đơn hàng, lưu PostgreSQL, bắn sự kiện RabbitMQ (Port: 8081)
│   ├── pom.xml
│   ├── Dockerfile                  # Dockerfile đa tầng (Multi-stage build) tối ưu dung lượng
│   └── src/main/...                # Source mã nguồn Java & Controller kết nối Spring AMQP & JPA
├── payment-service/                # Nhận event qua queue, xử lý thanh toán, lưu cache Redis (Port: 8082)
│   ├── pom.xml
│   ├── Dockerfile                  
│   └── src/main/...                # Consumer lắng nghe rabbitmq, cập nhật Redis State
├── notification-service/           # Nhận event qua queue, gửi email & xuất log (Port: 8083)
│   ├── pom.xml
│   ├── Dockerfile
│   └── src/main/...                # Consumer giả lập gửi mail SMTP với Trace ID kết nối
└── frontend/
    └── Dockerfile                  # Build ReactJS tĩnh bằng Vite và phân phối qua Web Server Nginx (Port: 8080)
```

---

## 🚀 2. Hướng Dẫn Chạy Hệ Thống Bằng Docker Compose

### Yêu cầu tối thiểu
- Máy tính đã cài sẵn **Docker** và **Docker Compose**.
- RAM trống tối thiểu: `4GB` (Do chạy đồng thời 3 JVM + Databases + RabbitMQ + Grafana Stack).

### Bước 1: Khởi động hệ thống
Mở terminal tại thư mục gốc của dự án này và chạy lệnh:
```bash
docker-compose up --build -d
```
Lệnh này sẽ tải các base image, thực hiện build nhị phân mã nguồn Java của cả 3 services Spring Boot, build Frontend React thành phân phối Nginx tĩnh, kích hoạt PostgreSQL, Redis, RabbitMQ, và liên kết toàn bộ dải công cụ Observability.

### Bước 2: Kiểm tra trạng thái các container
```bash
docker ps
```
Đảm bảo tất cả 12 container đều ở trạng thái `Up` hoặc `Up (healthy)`.

---

## 🎮 3. Kiểm Thử Quy Trình Nghiệp Vụ Trên Giao Diện (React Frontend)

Tru cập giao diện người dùng chính tại địa chỉ: **[http://localhost:8080](http://localhost:8080)**

1. Chọn các mặt hàng đồ ăn mong muốn (Ví dụ: **Sushi Deluxe**, **Spicy Ramen**).
2. Nhập Email người nhận.
3. Nhấp nút **"Đặt Hàng" (Send HTTP POST /api/orders)**.
4. Giao diện React sẽ gửi request HTTP POST sang **Order Service (Port: 8081)**.
5. Sau khi nhận được thông báo phản hồi thành công, đơn hàng sẽ hiển thị trong danh sách với trạng thái **PENDING** và chuyển tiếp tuần tự sang quy trình thanh toán + thông báo bất đồng bộ qua RabbitMQ.

---

## 📊 4. Giám Sát Metrics, Logs và Tracing (Observability Stack)

Hệ thống được cấu hình sẵn hoàn toàn để tự động thu thập thông tin mà không cần bạn thiết lập thủ công.

### A. Grafana Metrics & Logs (Prometheus + Loki)
- **Địa chỉ truy cập**: **[http://localhost:3001](http://localhost:3001)** (Admin: `admin` / Password: `admin`)
- **Dashboard định sẵn**: Truy cập **Dashboards** -> chọn **Spring Boot Food Delivery Dashboard** để xem biểu đồ thời gian thực:
  - **JVM Heap Memory**: Lượng bộ nhớ JVM RAM của từng service.
  - **System CPU Load**: Tốc độ xử lý CPU.
  - **HTTP Request Rate**: Thống kê số lượng request gọi sang các API.
  - **Loki Log Terminal**: Để xem logs từ các dịch vụ, vào mục **Explore**, chọn datasource là **Loki**, lọc theo container `{container="food-order-service"}` hoặc dịch vụ khác. Bạn sẽ thấy logs hiển thị có đính kèm `traceId` và `spanId` dưới dạng:
    `[order-service, trace_98a7..., span_109c...] INFO com.example...`

### B. Distributed Tracing (Jaeger Server)
- **Địa chỉ truy cập**: **[http://localhost:16686](http://localhost:16686)**
- **Kiểm tra luồng đi (Distributed traces)**:
  1. Trong ô tìm kiếm bên trái, chọn Service: **order-service**.
  2. Bấm **Find Traces**.
  3. Chọn một trace để xem chi tiết luồng gọi bất đồng bộ. Bạn sẽ thấy cây sơ đồ liên hợp:
     ```text
     order-service: POST /api/orders
       ├── order-service: postgresql INSERT (Lưu DB)
       ├── order-service: rabbitmq PUBLISH (Đẩy sự kiện)
             ├── payment-service: rabbitmq CONSUME (Nhận sự kiện)
             │     └── payment-service: redis SET (Lưu trạng thái thanh toán)
             └── notification-service: rabbitmq CONSUME (Nhận sự kiện)
     ```
     Mỗi nhịp đều hiển thị chính xác **thời gian xử lý (latency)** giúp bạn nhanh chóng tối ưu và xử lý thắt nút cổ chai (performance bottlenecks).

### C. Giao Diện Quản Lý RabbitMQ Message Broker
- **Địa chỉ truy cập**: **[http://localhost:15672](http://localhost:15672)** (User: `guest` / Password: `guest`)
- Bạn có thể xem trạng thái hàng đợi `orders.queue`, tốc độ truyền tải tin nhắn bất đồng bộ khi bấm đặt hàng liên tục.
