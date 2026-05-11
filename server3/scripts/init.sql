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
