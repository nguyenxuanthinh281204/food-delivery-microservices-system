package com.example.paymentservice.consumer;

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
        Object email = orderEvent.get("customerEmail");

        log.info("Consuming order.created event from RabbitMQ queue - Order ID: {}, Items: {}, Amount: ${}", 
                orderId, items, totalPrice);

        // 1. Simulate process payment delay
        try {
            log.info("Contacting external payment gateway (Visa/Mastercard simulation)...");
            Thread.sleep(1500); // Simulate processing delay
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            log.error("Payment processing thread was interrupted", e);
        }

        // 2. Build payment metadata object
        String transactionId = UUID.randomUUID().toString();
        Map<String, Object> paymentRecord = new HashMap<>();
        paymentRecord.put("orderId", orderId);
        paymentRecord.put("transactionId", transactionId);
        paymentRecord.put("amount", totalPrice);
        paymentRecord.put("status", "SUCCESS");
        paymentRecord.put("paymentGateway", "Stripe-Mock");

        // 3. Cache inside REDIS
        String redisKey = "payment:order:" + orderId;
        log.info("Saving processed payment state to Redis cache. Key: {}, Transaction: {}", redisKey, transactionId);
        redisTemplate.opsForValue().set(redisKey, paymentRecord, 1, TimeUnit.HOURS); // Expires after 1 hour

        log.info("Successfully approved payment details for Order ID: {} with Status: SUCCESS", orderId);
    }
}
