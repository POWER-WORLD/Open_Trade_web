import { Truck, Clock, Package, BarChart3 } from 'lucide-react';

// ─── Delivery Fleet Module ────────────────────────────────────────────────────
// Shown only for sellers whose space_type = 'goods' or 'hybrid_seller'.
// Gives sellers visibility and full management of their own delivery fleet.
// ─────────────────────────────────────────────────────────────────────────────

export const DELIVERY_FLEET_MODULES = [
  {
    id: 'fleet_agents',
    label: 'Delivery Agents',
    route: '/seller/fleet/agents',
    icon: Truck,
    section: 'Delivery Fleet',
    permissions: ['basic', 'premium', 'enterprise'],
    description: 'Manage active delivery agents for your shop',
  },
  {
    id: 'fleet_applications',
    label: 'Pending Applications',
    route: '/seller/fleet/applications',
    icon: Clock,
    section: 'Delivery Fleet',
    permissions: ['basic', 'premium', 'enterprise'],
    description: 'Review pending delivery agent applications',
  },
  {
    id: 'fleet_assignments',
    label: 'Assignments',
    route: '/seller/fleet/assignments',
    icon: Package,
    section: 'Delivery Fleet',
    permissions: ['basic', 'premium', 'enterprise'],
    description: 'Manage order deliveries and dispatch assignments',
  },
  {
    id: 'fleet_analytics',
    label: 'Fleet Analytics',
    route: '/seller/fleet/analytics',
    icon: BarChart3,
    section: 'Delivery Fleet',
    permissions: ['basic', 'premium', 'enterprise'],
    description: 'Delivery fulfillment rate, SLA and performance telemetry',
  },
];

export const DELIVERY_FLEET_MODULE = {
  id: 'delivery_fleet',
  label: 'Delivery Fleet',
  route: '/seller/fleet/agents',
  icon: Truck,
  section: 'Delivery Fleet',
  permissions: ['basic', 'premium', 'enterprise'],
  description: 'Manage delivery agents and assignments for your shop',
  submenus: [
    { label: 'Delivery Agents', route: '/seller/fleet/agents' },
    { label: 'Pending Applications', route: '/seller/fleet/applications' },
    { label: 'Assignments', route: '/seller/fleet/assignments' },
    { label: 'Fleet Analytics', route: '/seller/fleet/analytics' },
  ],
};

