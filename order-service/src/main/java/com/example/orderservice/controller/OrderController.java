package com.example.orderservice.controller;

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
        
        // 1. Initialize Order
        orderInput.setStatus("PENDING");
        Order savedOrder = orderRepository.save(orderInput);
        log.info("Order saved to PostgreSQL with Generated ID: {}", savedOrder.getId());

        // 2. Publish transactional event to RabbitMQ
        Map<String, Object> orderEvent = new HashMap<>();
        orderEvent.add("orderId", savedOrder.getId());
        orderEvent.add("items", savedOrder.getItems());
        orderEvent.add("totalPrice", savedOrder.getTotalPrice());
        orderEvent.add("customerEmail", savedOrder.getCustomerEmail());
        orderEvent.add("status", savedOrder.getStatus());

        log.info("Publishing 'order.created' event to RabbitMQ broker for Order ID: {}", savedOrder.getId());
        rabbitTemplate.convertAndSend(RabbitConfig.EXCHANGE_NAME, RabbitConfig.ROUTING_KEY, orderEvent);

        return ResponseEntity.ok(savedOrder);
    }

    @GetMapping
    public ResponseEntity<List<Order>> getAllOrders() {
        log.info("Fetching all active food orders from PostgreSQL");
        List<Order> orders = orderRepository.findAll();
        return ResponseEntity.ok(orders);
    }

    @GetMapping("/{id}")
    public ResponseEntity<Order> getOrderById(@PathVariable Long id) {
        log.info("Fetching details for Order ID: {}", id);
        return orderRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }
}
