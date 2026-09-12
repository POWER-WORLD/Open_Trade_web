-- Migration: Align Buyer Neon Workforce Keys to Universal VARCHAR(40) Identifiers
-- Target: Buyer Neon Database (broad-bar-60771048)

-- 1. Orders: Remove dead-end FK pointing to empty local delivery_agents table
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_assigned_delivery_agent_id_fkey;

-- 2. Orders: Alter assigned_delivery_agent_id to universal VARCHAR(40) (e.g. 'DA-2026-0001')
ALTER TABLE orders ALTER COLUMN assigned_delivery_agent_id TYPE VARCHAR(40);

-- 3. Bookings: Remove dead-end FK pointing to empty local service_operators table
ALTER TABLE bookings DROP CONSTRAINT IF EXISTS bookings_assigned_operator_id_fkey;

-- 4. Bookings: Alter assigned_operator_id to universal VARCHAR(40) (e.g. 'OP-2026-0001')
ALTER TABLE bookings ALTER COLUMN assigned_operator_id TYPE VARCHAR(40);
