# Delivery MongoDB Collections Plan

This plan mirrors the delivery execution data model for a future MongoDB migration or hybrid setup.

## delivery_agents
- _id
- agent_id
- name
- email
- phone
- password_hash
- status
- created_at

## delivery_orders
- _id
- order_id
- buyer_id
- seller_id
- shop_id
- total_amount
- payment_type
- cod_amount
- cod_collected_amount
- cod_settlement_status
- delivery_status
- delivery_status_updated_at
- priority
- delivery_distance_km
- estimated_time_minutes
- pickup_location { label, address, latitude, longitude }
- delivery_address { line1, line2, city, state, postal_code, country, latitude, longitude }
- proof { photo_url, signature_name, note, status }
- notes
- customer_rating
- timestamps { created_at, updated_at, accepted_at, picked_up_at, out_for_delivery_at, reached_location_at, delivered_at, rejected_at, failed_at }

## delivery_assignments
- _id
- order_id
- agent_id
- assigned_by
- assigned_at
- status

## delivery_status_logs
- _id
- order_id
- agent_id
- status
- notes
- created_at

## delivery_locations
- _id
- order_id
- agent_id
- latitude
- longitude
- accuracy_meters
- recorded_at

## delivery_notifications
- _id
- agent_id
- title
- body
- category
- severity
- is_read
- created_at

## delivery_earnings
- _id
- agent_id
- period_start
- period_end
- base_amount
- bonus_amount
- total_amount
- updated_at

## delivery_cod_records
- _id
- order_id
- agent_id
- amount_due
- amount_collected
- status
- collected_at
- settlement_reference
- created_at
