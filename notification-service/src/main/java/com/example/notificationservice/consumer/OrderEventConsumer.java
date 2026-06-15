package com.example.notificationservice.consumer;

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

        log.info("Consuming order.created event from RabbitMQ - Order ID: {}, Dispatching Customer Notification", orderId);

        // 1. Simulate mail send delay
        try {
            log.info("Formatting customer order confirmation invoice...");
            Thread.sleep(800); // Simulate rendering HTML template
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            log.error("Notification thread was interrupted", e);
        }

        // 2. Log sending email output (Simulated trace output)
        log.info("----------------------------------------------------------------------");
        log.info("📧 SIMULATED DISPATCH SUCCESSFUL!");
        log.info("To: {}", email);
        log.info("Subject: Order Confirmation for Order ID #{}", orderId);
        log.info("Body: Dear Client, thank you for ordering [{}] for a total price of ${}.", items, amount);
        log.info("Status: DELIVERED to SMTP relay standard mail queue");
        log.info("----------------------------------------------------------------------");

        log.info("Notification process thread finished cleanly for Order ID: {}", orderId);
    }
}
