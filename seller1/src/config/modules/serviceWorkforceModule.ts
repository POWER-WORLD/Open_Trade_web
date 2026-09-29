import { Wrench, Clock, CalendarCheck, BarChart3 } from 'lucide-react';

// ─── Service Workforce Module ─────────────────────────────────────────────────
// Shown only for sellers whose space_type = 'services' or 'hybrid_seller'.
// Gives sellers visibility and full management of their own service workforce.
// ─────────────────────────────────────────────────────────────────────────────

export const SERVICE_WORKFORCE_MODULES = [
  {
    id: 'workforce_executors',
    label: 'Service Executors',
    route: '/seller/workforce/executors',
    icon: Wrench,
    section: 'Service Workforce',
    permissions: ['basic', 'premium', 'enterprise'],
    description: 'Manage active service technicians and executors',
  },
  {
    id: 'workforce_applications',
    label: 'Pending Applications',
    route: '/seller/workforce/applications',
    icon: Clock,
    section: 'Service Workforce',
    permissions: ['basic', 'premium', 'enterprise'],
    description: 'Review pending service executor applications',
  },
  {
    id: 'workforce_assignments',
    label: 'Assignments',
    route: '/seller/workforce/assignments',
    icon: CalendarCheck,
    section: 'Service Workforce',
    permissions: ['basic', 'premium', 'enterprise'],
    description: 'Manage service booking allocations',
  },
  {
    id: 'workforce_analytics',
    label: 'Workforce Analytics',
    route: '/seller/workforce/analytics',
    icon: BarChart3,
    section: 'Service Workforce',
    permissions: ['basic', 'premium', 'enterprise'],
    description: 'Workforce productivity, job completion rates and metrics',
  },
];

export const SERVICE_WORKFORCE_MODULE = {
  id: 'service_workforce',
  label: 'Service Workforce',
  route: '/seller/workforce/executors',
  icon: Wrench,
  section: 'Service Workforce',
  permissions: ['basic', 'premium', 'enterprise'],
  description: 'Manage service executors and assignments for your shop',
  submenus: [
    { label: 'Service Executors', route: '/seller/workforce/executors' },
    { label: 'Pending Applications', route: '/seller/workforce/applications' },
    { label: 'Assignments', route: '/seller/workforce/assignments' },
    { label: 'Workforce Analytics', route: '/seller/workforce/analytics' },
  ],
};

