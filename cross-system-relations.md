# Cross-System Relationships & Event-Driven Data Pipeline

This document defines the cross-system data synchronization pipeline, event architecture, and communication guidelines that eliminate direct database sharing.

---

## 1. Decentralized Domain Access Rules
In accordance with production microservice patterns:
1. **Strict Isolation:** No service has credentials to access databases owned by other domains.
2. **API Access Gateways:** If a service requires real-time data from another service, it must invoke a REST/GraphQL API endpoint on that service's backend.
3. **Replication via Sync Pipelines:** Read-heavy queries (e.g., a buyer browsing catalog items) are served from local read-only collections synchronized via an asynchronous event bus.

---

## 2. Marketplace Synchronization Pipeline

Catalog items created by sellers must propagate to the buyer database for marketplace discovery.

```
┌─────────────────┐
│ Seller Frontend │
└────────┬────────┘
         │
         ▼
┌─────────────────┐       Creates Product in
│ Seller Backend  ├─────────────────────────────────┐
│    (server1)    │                                 │
└─────────────────┘                                 ▼
                                            ┌───────────────┐
                                            │   Seller DB   │
                                            └───────────────┘
                                                    │
                                                    ▼
┌─────────────────┐      Dispatches Event           │
│    Event Bus    │ ◄───────────────────────────────┘
│  (Kafka/Redis)  │
└────────┬────────┘
         │
         ▼   Pushes ProductCreated Event to
┌─────────────────┐
│  Buyer Backend  │
│    (server2)    │
└────────┬────────┘
         │
         ▼   Upserts read-only catalog cache in
┌─────────────────┐
│    Buyer DB     │
│ (messages/cache)│
└─────────────────┘
```

1. **Seller Action:** A seller creates or updates a product via `seller1` which POSTs to `server1` (Seller Backend).
2. **Persistence:** `server1` validates, generates a `prd_xxxxx` ID, and persists metadata in `opentrade_seller_db`.
3. **Event Dispatch:** `server1` publishes a `ProductCreated` or `ProductUpdated` event to the message broker (RabbitMQ/Redis/Kafka).
4. **Consumption:** `server2` (Buyer Backend) listens to catalog event topics.
5. **Replication:** `server2` receives the DTO payload and writes a normalized representation to its localized read-only marketplace catalog collection in `opentrade_buyer_db`.

---

## 3. Event Catalog & Payload Specifications

Below are the core system events that coordinate state changes across domains:

### `ProductCreated` / `ProductUpdated`
* **Trigger:** Product catalog addition/update on Seller Backend.
* **Producer:** `server1`
* **Consumer:** `server2`
* **Payload:**
  ```json
  {
    "event_id": "evt_550e8400e29b",
    "event_type": "ProductCreated",
    "timestamp": "2026-06-17T17:42:00Z",
    "data": {
      "product_id": "prd_789123456abc",
      "shop_id": "shp_34567890defg",
      "product_name": "Premium Cotton Shirt",
      "description": "High-quality organic cotton shirt.",
      "status": "active",
      "categories": ["apparel", "men"],
      "variants": [
        {
          "variant_id": "vrt_1122334455aa",
          "sku_code": "SH-COT-RED-S",
          "price": 1299.00,
          "attributes": { "color": "Red", "size": "S" }
        }
      ]
    }
  }
  ```

### `ProductDeleted`
* **Trigger:** Product soft-deleted on Seller Backend.
* **Producer:** `server1`
* **Consumer:** `server2`
* **Payload:** `event_id`, `event_type`, `product_id`, `shop_id`, `deleted_at`.

### `OrderPlaced`
* **Trigger:** Buyer completes checkout on Buyer Backend.
* **Producer:** `server2`
* **Consumer:** `server1` (Seller order fulfillment), `server3` (Delivery assignment)
* **Payload:**
  ```json
  {
    "event_id": "evt_9876543210ab",
    "event_type": "OrderPlaced",
    "timestamp": "2026-06-17T17:42:30Z",
    "data": {
      "order_id": "ord_5566778899bb",
      "buyer_id": "byr_123456789xyz",
      "seller_id": "usr_998877665abc",
      "shop_id": "shp_34567890defg",
      "total_amount": 2598.00,
      "items": [
        {
          "product_id": "prd_789123456abc",
          "variant_id": "vrt_1122334455aa",
          "quantity": 2,
          "price": 1299.00
        }
      ],
      "shipping_address": {
        "line1": "Flat 402, Skyline Towers",
        "city": "Mumbai",
        "state": "Maharashtra",
        "pincode": "400001",
        "country": "IN"
      }
    }
  }
  ```

### `BookingCreated`
* **Trigger:** Buyer books a service slot on Buyer Backend.
* **Producer:** `server2`
* **Consumer:** `server1` (Provider scheduling), `server3` (Workforce assignment)

### `ReviewAdded`
* **Trigger:** Buyer submits review on Buyer Backend.
* **Producer:** `server2`
* **Consumer:** `server1` (Aggregates store `reviews_summary`)

### `DeliveryCompleted`
* **Trigger:** Courier inputs OTP and completes delivery on Operator Backend.
* **Producer:** `server3`
* **Consumer:** `server2` (Updates order status to `delivered`), `server1` (Triggers seller wallet balance release)

### `ServiceCompleted`
* **Trigger:** Operator completes session on Operator Backend.
* **Producer:** `server3`
* **Consumer:** `server2` (Updates booking status to `completed`), `server1` (Triggers provider wallet balance release)

### `PaymentCompleted`
* **Trigger:** Payment gateway callback verifies transaction.
* **Producer:** `server2` (Buyer Payment Gateway listener)
* **Consumer:** `server1` (Triggers order/booking fulfillment state), `server3` (Releases delivery workflow block)
