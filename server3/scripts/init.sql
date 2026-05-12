-- Delivery agents
CREATE TABLE IF NOT EXISTS delivery_agents (
  id BIGSERIAL PRIMARY KEY,
  agent_id VARCHAR(40) UNIQUE NOT NULL,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  phone VARCHAR(30) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Service operators
CREATE TABLE IF NOT EXISTS service_operators (
  id BIGSERIAL PRIMARY KEY,
  operator_id VARCHAR(40) UNIQUE NOT NULL,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  phone VARCHAR(30) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Buyer users (minimal for demo/testing)
CREATE TABLE IF NOT EXISTS buyer_users (
  user_id VARCHAR(16) PRIMARY KEY,
  buyer_id VARCHAR(17) UNIQUE NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  phone VARCHAR(20) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  email_verified BOOLEAN NOT NULL DEFAULT FALSE,
  phone_verified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Orders (minimal for demo/testing)
CREATE TABLE IF NOT EXISTS orders (
  order_id UUID PRIMARY KEY,
  buyer_id VARCHAR(17) NOT NULL,
  seller_id VARCHAR(32) NOT NULL,
  shop_id VARCHAR(120),
  total_amount NUMERIC(12, 2) NOT NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'pending',
  payment_status VARCHAR(50) NOT NULL DEFAULT 'pending',
  address JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Order items (minimal for demo/testing)
CREATE TABLE IF NOT EXISTS order_items (
  order_item_id UUID PRIMARY KEY,
  order_id UUID NOT NULL REFERENCES orders(order_id) ON DELETE CASCADE,
  product_id VARCHAR(120) NOT NULL,
  quantity INT NOT NULL,
  price NUMERIC(12, 2) NOT NULL,
  total_price NUMERIC(12, 2) NOT NULL
);

-- Bookings (minimal for demo/testing)
CREATE TABLE IF NOT EXISTS bookings (
  booking_id UUID PRIMARY KEY,
  buyer_id VARCHAR(17) NOT NULL,
  provider_id VARCHAR(32) NOT NULL,
  service_id VARCHAR(120) NOT NULL,
  booking_date DATE NOT NULL,
  time_slot VARCHAR(50) NOT NULL,
  price NUMERIC(12, 2) NOT NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'pending',
  payment_status VARCHAR(50) NOT NULL DEFAULT 'pending',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Orders updates
ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS assigned_delivery_agent_id BIGINT,
  ADD COLUMN IF NOT EXISTS delivery_status VARCHAR(30) NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS otp VARCHAR(10) DEFAULT '123456',
  ADD COLUMN IF NOT EXISTS delivery_notes TEXT;

ALTER TABLE orders
  ALTER COLUMN delivery_status SET DEFAULT 'assigned';

ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS payment_type VARCHAR(20) NOT NULL DEFAULT 'prepaid',
  ADD COLUMN IF NOT EXISTS cod_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS cod_collected_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS cod_collected_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS cod_settlement_status VARCHAR(20) NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS delivery_distance_km NUMERIC(10, 2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS estimated_time_minutes INT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS priority VARCHAR(20) NOT NULL DEFAULT 'medium',
  ADD COLUMN IF NOT EXISTS pickup_location JSONB,
  ADD COLUMN IF NOT EXISTS proof_status VARCHAR(20) NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS proof_photo_url TEXT,
  ADD COLUMN IF NOT EXISTS proof_signature_name TEXT,
  ADD COLUMN IF NOT EXISTS proof_notes TEXT,
  ADD COLUMN IF NOT EXISTS delivery_status_updated_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS accepted_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS picked_up_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS out_for_delivery_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS reached_location_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS delivered_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS rejected_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS failed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS rejected_reason TEXT,
  ADD COLUMN IF NOT EXISTS failed_reason TEXT,
  ADD COLUMN IF NOT EXISTS delivery_fee NUMERIC(12, 2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS customer_rating NUMERIC(3, 2);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'fk_orders_delivery_agent'
  ) THEN
    ALTER TABLE orders
      ADD CONSTRAINT fk_orders_delivery_agent
      FOREIGN KEY (assigned_delivery_agent_id) REFERENCES delivery_agents(id) ON DELETE SET NULL;
  END IF;
END $$;

-- Bookings updates
ALTER TABLE bookings
  ADD COLUMN IF NOT EXISTS assigned_operator_id BIGINT,
  ADD COLUMN IF NOT EXISTS completion_status VARCHAR(30) NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS otp VARCHAR(10) DEFAULT '123456',
  ADD COLUMN IF NOT EXISTS completion_notes TEXT;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'fk_bookings_operator'
  ) THEN
    ALTER TABLE bookings
      ADD CONSTRAINT fk_bookings_operator
      FOREIGN KEY (assigned_operator_id) REFERENCES service_operators(id) ON DELETE SET NULL;
  END IF;
END $$;

-- Indexes
CREATE INDEX IF NOT EXISTS idx_orders_assigned_delivery_agent_id ON orders (assigned_delivery_agent_id);
CREATE INDEX IF NOT EXISTS idx_orders_delivery_status ON orders (delivery_status);
CREATE INDEX IF NOT EXISTS idx_bookings_assigned_operator_id ON bookings (assigned_operator_id);
CREATE INDEX IF NOT EXISTS idx_bookings_completion_status ON bookings (completion_status);

-- Service execution: executor readiness columns and tables
ALTER TABLE bookings
  ADD COLUMN IF NOT EXISTS assigned_executor_id BIGINT,
  ADD COLUMN IF NOT EXISTS service_status VARCHAR(40) NOT NULL DEFAULT 'booked',
  ADD COLUMN IF NOT EXISTS service_priority VARCHAR(20) NOT NULL DEFAULT 'medium',
  ADD COLUMN IF NOT EXISTS service_address JSONB,
  ADD COLUMN IF NOT EXISTS estimated_duration_minutes INT DEFAULT 0;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'fk_bookings_executor'
  ) THEN
    ALTER TABLE bookings
      ADD CONSTRAINT fk_bookings_executor
      FOREIGN KEY (assigned_executor_id) REFERENCES service_operators(id) ON DELETE SET NULL;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_bookings_assigned_executor_id ON bookings (assigned_executor_id);
CREATE INDEX IF NOT EXISTS idx_bookings_service_status ON bookings (service_status);

-- Service execution logs, locations, proofs, notifications, work sessions, earnings
CREATE TABLE IF NOT EXISTS service_status_logs (
  id BIGSERIAL PRIMARY KEY,
  booking_id UUID NOT NULL REFERENCES bookings(booking_id) ON DELETE CASCADE,
  executor_id BIGINT NOT NULL REFERENCES service_operators(id) ON DELETE CASCADE,
  status VARCHAR(40) NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS service_locations (
  id BIGSERIAL PRIMARY KEY,
  executor_id BIGINT NOT NULL REFERENCES service_operators(id) ON DELETE CASCADE,
  booking_id UUID NOT NULL REFERENCES bookings(booking_id) ON DELETE CASCADE,
  latitude NUMERIC(9,6) NOT NULL,
  longitude NUMERIC(9,6) NOT NULL,
  accuracy_meters NUMERIC(10,2),
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS service_notifications (
  id BIGSERIAL PRIMARY KEY,
  executor_id BIGINT NOT NULL REFERENCES service_operators(id) ON DELETE CASCADE,
  title VARCHAR(200) NOT NULL,
  body TEXT NOT NULL,
  category VARCHAR(60) NOT NULL,
  severity VARCHAR(20) NOT NULL DEFAULT 'info',
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS service_proofs (
  id BIGSERIAL PRIMARY KEY,
  booking_id UUID NOT NULL REFERENCES bookings(booking_id) ON DELETE CASCADE,
  executor_id BIGINT NOT NULL REFERENCES service_operators(id) ON DELETE CASCADE,
  before_images JSONB,
  after_images JSONB,
  otp VARCHAR(32),
  signature_name TEXT,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS service_work_sessions (
  id BIGSERIAL PRIMARY KEY,
  booking_id UUID NOT NULL REFERENCES bookings(booking_id) ON DELETE CASCADE,
  executor_id BIGINT NOT NULL REFERENCES service_operators(id) ON DELETE CASCADE,
  started_at TIMESTAMPTZ,
  paused_at TIMESTAMPTZ,
  resumed_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  total_minutes INT DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS service_executor_earnings (
  id BIGSERIAL PRIMARY KEY,
  executor_id BIGINT NOT NULL REFERENCES service_operators(id) ON DELETE CASCADE,
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  base_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  bonus_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  total_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Delivery operations tables
CREATE TABLE IF NOT EXISTS delivery_status_logs (
  id BIGSERIAL PRIMARY KEY,
  order_id UUID NOT NULL REFERENCES orders(order_id) ON DELETE CASCADE,
  agent_id BIGINT NOT NULL REFERENCES delivery_agents(id) ON DELETE CASCADE,
  status VARCHAR(30) NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS delivery_locations (
  id BIGSERIAL PRIMARY KEY,
  agent_id BIGINT NOT NULL REFERENCES delivery_agents(id) ON DELETE CASCADE,
  order_id UUID NOT NULL REFERENCES orders(order_id) ON DELETE CASCADE,
  latitude NUMERIC(9, 6) NOT NULL,
  longitude NUMERIC(9, 6) NOT NULL,
  accuracy_meters NUMERIC(10, 2),
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS delivery_notifications (
  id BIGSERIAL PRIMARY KEY,
  agent_id BIGINT NOT NULL REFERENCES delivery_agents(id) ON DELETE CASCADE,
  title VARCHAR(200) NOT NULL,
  body TEXT NOT NULL,
  category VARCHAR(60) NOT NULL,
  severity VARCHAR(20) NOT NULL DEFAULT 'info',
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS delivery_cod_records (
  id BIGSERIAL PRIMARY KEY,
  order_id UUID NOT NULL REFERENCES orders(order_id) ON DELETE CASCADE,
  agent_id BIGINT NOT NULL REFERENCES delivery_agents(id) ON DELETE CASCADE,
  amount_due NUMERIC(12, 2) NOT NULL DEFAULT 0,
  amount_collected NUMERIC(12, 2) NOT NULL DEFAULT 0,
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  collected_at TIMESTAMPTZ,
  settlement_reference VARCHAR(120),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS delivery_earnings (
  id BIGSERIAL PRIMARY KEY,
  agent_id BIGINT NOT NULL REFERENCES delivery_agents(id) ON DELETE CASCADE,
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  base_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  bonus_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  total_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS delivery_proofs (
  id BIGSERIAL PRIMARY KEY,
  order_id UUID NOT NULL REFERENCES orders(order_id) ON DELETE CASCADE,
  agent_id BIGINT NOT NULL REFERENCES delivery_agents(id) ON DELETE CASCADE,
  photo_url TEXT,
  signature_name TEXT,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
