package com.example.orderservice.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "food_orders")
public class Order {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String items;
    private Double totalPrice;
    private String status; // PENDING, PAID, COMPLETED, FAILED
    private String customerEmail;
    private LocalDateTime createdAt;

    // Default Constructor
    public Order() {
        this.createdAt = LocalDateTime.now();
    }

    public Order(String items, Double totalPrice, String status, String customerEmail) {
        this();
        this.items = items;
        this.totalPrice = totalPrice;
        this.status = status;
        this.customerEmail = customerEmail;
    }

    // Getters and Setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getItems() { return items; }
    public void setItems(String items) { this.items = items; }

    public Double getTotalPrice() { return totalPrice; }
    public void setTotalPrice(Double totalPrice) { this.totalPrice = totalPrice; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getCustomerEmail() { return customerEmail; }
    public void setCustomerEmail(String customerEmail) { this.customerEmail = customerEmail; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
