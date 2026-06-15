export interface SourceFile {
  name: string;
  path: string;
  language: string;
  description: string;
  content: string;
}

export const SOURCE_FILES: SourceFile[] = [
  {
    name: "docker-compose.yml",
    path: "/docker-compose.yml",
    language: "yaml",
    description: "Cấu hình Docker Compose gom tất cả Database, Broker, Services và Observability Stack chạy mượt mà bằng một lệnh duy nhất.",
    content: `version: '3.8'

services:
  # DATABASES & BROKERS (HẠ TẦNG)
  postgres-db:
    image: postgres:15-alpine
    container_name: food-postgres
    ports:
      - "5432:5432"
    environment:
      POSTGRES_DB: order_db
      POSTGRES_USER: dev_user
      POSTGRES_PASSWORD: dev_password
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U dev_user -d order_db"]
      interval: 10s
      timeout: 5s
      retries: 5

  redis-cache:
    image: redis:7-alpine
    container_name: food-redis
    ports:
      - "6379:6379"

  rabbitmq-broker:
    image: rabbitmq:3-management-alpine
    container_name: food-rabbitmq
    ports:
      - "5672:5672"
      - "15672:15672"
    environment:
      RABBITMQ_DEFAULT_USER: guest
      RABBITMQ_DEFAULT_PASS: guest

  # OBSERVABILITY STACK (GIÁM SÁT)
  jaeger:
    image: jaegertracing/all-in-one:1.53
    container_name: food-jaeger
    ports:
      - "16686:16686" # Web UI
      - "4317:4317"   # OTLP gRPC
      - "4318:4318"   # OTLP HTTP
    environment:
      - COLLECTOR_OTLP_ENABLED=true

  prometheus:
    image: prom/prometheus:v2.49.1
    container_name: food-prometheus
    volumes:
      - ./prometheus/prometheus.yml:/etc/prometheus/prometheus.yml
    ports:
      - "9090:9090"

  loki:
    image: grafana/loki:2.9.3
    container_name: food-loki
    ports:
      - "3100:3100"

  promtail:
    image: grafana/promtail:2.9.3
    container_name: food-promtail
    volumes:
      - /var/lib/docker/containers:/var/lib/docker/containers:ro
      - ./promtail/promtail-config.yml:/etc/promtail/promtail-config.yml
    depends_on:
      - loki

  grafana:
    image: grafana/grafana:10.2.3
    container_name: food-grafana
    ports:
      - "3001:3000"
    volumes:
      - ./grafana/provisioning:/etc/grafana/provisioning
    environment:
      - GF_SECURITY_ADMIN_USER=admin
      - GF_SECURITY_ADMIN_PASSWORD=admin

  # SPRING BOOT SERVICES
  order-service:
    build:
      context: ./order-service
    container_name: food-order-service
    ports:
      - "8081:8081"
    environment:
      - SPRING_DATASOURCE_URL=jdbc:postgresql://postgres-db:5432/order_db
      - SPRING_DATASOURCE_USERNAME=dev_user
      - SPRING_DATASOURCE_PASSWORD=dev_password
      - SPRING_RABBITMQ_HOST=rabbitmq-broker
      - MANAGEMENT_OTLP_TRACING_ENDPOINT=http://jaeger:4318/v1/traces
    depends_on:
      postgres-db: { condition: service_healthy }

  payment-service:
    build:
      context: ./payment-service
    container_name: food-payment-service
    ports:
      - "8082:8082"
    environment:
      - SPRING_RABBITMQ_HOST=rabbitmq-broker
      - SPRING_DATA_REDIS_HOST=redis-cache
      - MANAGEMENT_OTLP_TRACING_ENDPOINT=http://jaeger:4318/v1/traces

  notification-service:
    build:
      context: ./notification-service
    container_name: food-notification-service
    ports:
      - "8083:8083"
    environment:
      - SPRING_RABBITMQ_HOST=rabbitmq-broker
      - MANAGEMENT_OTLP_TRACING_ENDPOINT=http://jaeger:4318/v1/traces`
  },
  {
    name: "OrderController.java",
    path: "/order-service/.../OrderController.java",
    language: "java",
    description: "Nhận yêu cầu POST mới, lưu vào PostgreSQL database thông qua JPA Repository, tạo sự kiện gửi đi chứa siêu dữ liệu đơn hàng và publish vào RabbitMQ.",
    content: `package com.example.orderservice.controller;

import com.example.orderservice.config.RabbitConfig;
import com.example.orderservice.model.Order;
import com.example.orderservice.repository.OrderRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/orders")
@CrossOrigin(origins = "*")
public class OrderController {

    private static final Logger log = LoggerFactory.getLogger(OrderController.class);
    private final OrderRepository orderRepository;
    private final RabbitTemplate rabbitTemplate;

    public OrderController(OrderRepository orderRepository, RabbitTemplate rabbitTemplate) {
        this.orderRepository = orderRepository;
        this.rabbitTemplate = rabbitTemplate;
    }

    @PostMapping
    public ResponseEntity<Order> createOrder(@RequestBody Order orderInput) {
        log.info("Received request to place a new food order for: {}", orderInput.getItems());
        
        orderInput.setStatus("PENDING");
        Order savedOrder = orderRepository.save(orderInput);
        log.info("Order saved to PostgreSQL with Generated ID: {}", savedOrder.getId());

        Map<String, Object> orderEvent = new HashMap<>();
        orderEvent.put("orderId", savedOrder.getId());
        orderEvent.put("items", savedOrder.getItems());
        orderEvent.put("totalPrice", savedOrder.getTotalPrice());
        orderEvent.put("customerEmail", savedOrder.getCustomerEmail());
        orderEvent.put("status", savedOrder.getStatus());

        log.info("Publishing 'order.created' event to RabbitMQ for Order ID: {}", savedOrder.getId());
        rabbitTemplate.convertAndSend(RabbitConfig.EXCHANGE_NAME, RabbitConfig.ROUTING_KEY, orderEvent);

        return ResponseEntity.ok(savedOrder);
    }
}`
  },
  {
    name: "OrderEventConsumer (Payment)",
    path: "/payment-service/.../consumer/OrderEventConsumer.java",
    language: "java",
    description: "Lắng nghe sự kiện 'order.created' từ hàng đợi RabbitMQ, giả lập gọi cổng thanh toán Visa/Mastercard với độ trễ 1.5s, lưu thông tin giao dịch vào Redis Cache.",
    content: `package com.example.paymentservice.consumer;

import com.example.paymentservice.config.RabbitConfig;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Component;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.TimeUnit;

@Component
public class OrderEventConsumer {

    private static final Logger log = LoggerFactory.getLogger(OrderEventConsumer.class);
    private final RedisTemplate<String, Object> redisTemplate;

    public OrderEventConsumer(RedisTemplate<String, Object> redisTemplate) {
        this.redisTemplate = redisTemplate;
    }

    @RabbitListener(queues = RabbitConfig.QUEUE_NAME)
    public void consumeOrderCreatedEvent(Map<String, Object> orderEvent) {
        Object orderId = orderEvent.get("orderId");
        Object items = orderEvent.get("items");
        Object totalPrice = orderEvent.get("totalPrice");

        log.info("Consuming order.created event from RabbitMQ - Order ID: {}, Amount: \${}", orderId, totalPrice);

        try {
            log.info("Contacting external payment gateway (Visa/Mastercard simulation)...");
            Thread.sleep(1500); // Độ trễ xử lý giả lập
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }

        String transactionId = UUID.randomUUID().toString();
        Map<String, Object> paymentRecord = new HashMap<>();
        paymentRecord.put("orderId", orderId);
        paymentRecord.put("transactionId", transactionId);
        paymentRecord.put("status", "SUCCESS");

        String redisKey = "payment:order:" + orderId;
        log.info("Saving payment status to Redis. Key: {}, Transaction: {}", redisKey, transactionId);
        redisTemplate.opsForValue().set(redisKey, paymentRecord, 1, TimeUnit.HOURS);

        log.info("Approved payment details for Order ID: {} - Status: SUCCESS", orderId);
    }
}`
  },
  {
    name: "OrderEventConsumer (Notification)",
    path: "/notification-service/.../consumer/OrderEventConsumer.java",
    language: "java",
    description: "Lắng nghe tin nhắn bất đồng bộ từ cùng một hàng đợi của Broker, giả lập render HTML template hóa đơn và gửi email thông báo thành công đến địa chỉ email nhận.",
    content: `package com.example.notificationservice.consumer;

import com.example.notificationservice.config.RabbitConfig;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;
import java.util.Map;

@Component
public class OrderEventConsumer {

    private static final Logger log = LoggerFactory.getLogger(OrderEventConsumer.class);

    @RabbitListener(queues = RabbitConfig.QUEUE_NAME)
    public void consumeOrderCreatedEvent(Map<String, Object> orderEvent) {
        Object orderId = orderEvent.get("orderId");
        Object items = orderEvent.get("items");
        Object amount = orderEvent.get("totalPrice");
        Object email = orderEvent.get("customerEmail");

        log.info("Consuming order.created event from RabbitMQ - Order ID: {}", orderId);

        try {
            log.info("Formatting customer order confirmation invoice...");
            Thread.sleep(800); // Delay giả lập
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }

        log.info("----------------------------------------------------------------------");
        log.info("📧 SIMULATED DISPATCH SUCCESSFUL!");
        log.info("To: {}", email);
        log.info("Subject: Order Confirmation for Order ID #{}", orderId);
        log.info("Body: Dear Client, thank you for ordering [{}] for a total price of \${}.", items, amount);
        log.info("Status: DELIVERED to SMTP relay standard mail queue");
        log.info("----------------------------------------------------------------------");
    }
}`
  },
  {
    name: "pom.xml (Order Service)",
    path: "/order-service/pom.xml",
    language: "xml",
    description: "Khai báo các thư viện tích hợp hệ thống giám sát Prometheus và OpenTelemetry distributed tracing theo tiêu chuẩn Micrometer Tracing trong Spring Boot 3.x.",
    content: `<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0" ...>
	<parent>
		<groupId>org.springframework.boot</groupId>
		<artifactId>spring-boot-starter-parent</artifactId>
		<version>3.2.2</version>
	</parent>
	<dependencies>
		<dependency>
			<groupId>org.springframework.boot</groupId>
			<artifactId>spring-boot-starter-data-jpa</artifactId>
		</dependency>
		<dependency>
			<groupId>org.springframework.boot</groupId>
			<artifactId>spring-boot-starter-amqp</artifactId>
		</dependency>

		<!-- Observability: Actuator & Prometheus Scraper -->
		<dependency>
			<groupId>org.springframework.boot</groupId>
			<artifactId>spring-boot-starter-actuator</artifactId>
		</dependency>
		<dependency>
			<groupId>io.micrometer</groupId>
			<artifactId>micrometer-registry-prometheus</artifactId>
		</dependency>

		<!-- Observability: OpenTelemetry Tracing Bridge -->
		<dependency>
			<groupId>io.micrometer</groupId>
			<artifactId>micrometer-tracing-bridge-otel</artifactId>
		</dependency>
		<dependency>
			<groupId>io.opentelemetry</groupId>
			<artifactId>opentelemetry-exporter-otlp</artifactId>
		</dependency>
	</dependencies>
</project>`
  },
  {
    name: "application.yml (Order Service)",
    path: "/order-service/src/main/resources/application.yml",
    language: "yaml",
    description: "Cấu hình xuất thông số Prometheus, cài đặt điểm nhận trace OTLP cho Jaeger và định dạng pattern log chứa mã định danh duy nhất traceId, spanId.",
    content: `server:
  port: 8081

spring:
  application:
    name: order-service
  datasource:
    url: \${SPRING_DATASOURCE_URL:jdbc:postgresql://postgres-db:5432/order_db}

# Mở các endpoint giám sát hiệu năng
management:
  endpoints:
    web:
      exposure:
        include: "health,prometheus,metrics"
  otlp:
    tracing:
      endpoint: http://jaeger:4318/v1/traces
  tracing:
    sampling:
      probability: 1.0 # Lưu lại 100% trace log

# Log format bổ sung mã tracing: [tên-phân-hệ, traceId, spanId]
logging:
  pattern:
    console: "%d{yyyy-MM-dd} [%\${spring.application.name},%X{traceId:-},%X{spanId:-}] %-5level - %msg%n"`
  },
  {
    name: "prometheus.yml",
    path: "/prometheus/prometheus.yml",
    language: "yaml",
    description: "Cấu hình scraper tự động, quét theo chu kỳ 5 giây để gom dữ liệu đo lường từ Actuator của các microservices.",
    content: `global:
  scrape_interval: 5s
  evaluation_interval: 5s

scrape_configs:
  - job_name: 'order-service'
    metrics_path: '/actuator/prometheus'
    static_configs:
      - targets: ['order-service:8081']

  - job_name: 'payment-service'
    metrics_path: '/actuator/prometheus'
    static_configs:
      - targets: ['payment-service:8082']

  - job_name: 'notification-service'
    metrics_path: '/actuator/prometheus'
    static_configs:
      - targets: ['notification-service:8083']`
  },
  {
    name: "promtail-config.yml",
    path: "/promtail/promtail-config.yml",
    language: "yaml",
    description: "Cấu hình thu thập log từ Docker container, ánh xạ container_name vào nhãn 'container' của Grafana Loki.",
    content: `server:
  http_listen_port: 9080

positions:
  filename: /tmp/positions.yaml

clients:
  - url: http://loki:3100/loki/api/v1/push

scrape_configs:
  - job_name: container-logs
    docker_sd_configs:
      - host: unix:///var/run/docker.sock
        refresh_interval: 5s
    relabel_configs:
      - source_labels: ['__meta_docker_container_name']
        regex: '/(.*)'
        target_label: 'container'`
  }
];
