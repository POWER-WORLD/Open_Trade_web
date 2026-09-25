import { 
  Briefcase, 
  Calendar, 
  Clock, 
  Award, 
  MapPin,
  FileText,
  Users,
  TrendingUp,
  Star
} from 'lucide-react';

// SERVICE-SPECIFIC MODULES - Only visible for space_type = 'services' or 'hybrid'
export const SERVICE_MODULES = [
  // SALES MANAGEMENT - Bookings
  {
    id: 'bookings',
    label: 'Bookings',
    route: '/seller/bookings',
    icon: Calendar,
    section: 'Sales Management',
    permissions: ['basic', 'premium', 'enterprise'],
    description: 'Manage service bookings'
  },
  // CATALOG - Service Management
  {
    id: 'services',
    label: 'Service Management',
    route: '/seller/services',
    icon: Briefcase,
    section: 'Catalog',
    permissions: ['basic', 'premium', 'enterprise'],
    description: 'Manage your services',
    submenus: [
      { label: 'All Services', route: '/seller/services' },
      { label: 'add Services', route: '/seller/services/add' }
    ]
  },
  // OPERATIONS - Availability
  {
    id: 'availability',
    label: 'Availability & Schedule',
    route: '/seller/calendar',
    icon: Clock,
    section: 'Operations',
    permissions: ['basic', 'premium', 'enterprise'],
    description: 'Manage your schedule',
    submenus: [
      { label: 'Set Availability', route: '/seller/calendar' },
      { label: 'Working Hours', route: '/seller/calendar/hours' },
      { label: 'Holiday Mode', route: '/seller/calendar/holidays' },
      { label: 'Calendar View', route: '/seller/calendar/view' }
    ]
  },
  // OPERATIONS - Service Pricing & Policies
  {
    id: 'service_pricing_policies',
    label: 'Pricing & Policies Management',
    route: '/seller/services/pricing',
    icon: FileText,
    section: 'Operations',
    permissions: ['basic', 'premium', 'enterprise'],
    description: 'Manage service pricing and policy rules',
    submenus: [
      { label: 'Pricing & Policies', route: '/seller/services/pricing' },
      { label: 'Service Packages', route: '/seller/services/packages' }
    ]
  },
  // MARKETING - Portfolio
  {
    id: 'portfolio',
    label: 'Portfolio & Credentials',
    route: '/seller/portfolio',
    icon: Award,
    section: 'Marketing',
    permissions: ['basic', 'premium', 'enterprise'],
    description: 'Showcase your work',
    submenus: [
      { label: 'Work Samples', route: '/seller/portfolio/samples' },
      { label: 'Certifications', route: '/seller/portfolio/certifications' },
      { label: 'Experience Details', route: '/seller/portfolio/experience' }
    ]
  },
  // PERFORMANCE - Service Analytics
  {
    id: 'service_performance',
    label: 'Service Performance',
    route: '/seller/analytics/services',
    icon: TrendingUp,
    section: 'Performance',
    permissions: ['basic', 'premium', 'enterprise'],
    description: 'Service analytics',
    submenus: [
      { label: 'Job Completion Rate', route: '/seller/analytics/services/completion' },
      { label: 'Client Retention', route: '/seller/analytics/services/retention' },
      { label: 'Booking Analytics', route: '/seller/analytics/services' }
    ]
  },
  // SALES MANAGEMENT - Customers (shared with goods)
  {
    id: 'customers',
    label: 'Customers',
    route: '/seller/customers',
    icon: Users,
    section: 'Sales Management',
    permissions: ['basic', 'premium', 'enterprise'],
    description: 'Manage customer relationships'
  },
  // REPUTATION - Service Reviews
  {
    id: 'reviews',
    label: 'Reviews & Ratings',
    route: '/seller/reviews/shop',
    icon: Star,
    section: 'Reputation',
    permissions: ['basic', 'premium', 'enterprise'],
    description: 'Customer reviews and ratings',
    submenus: [
      { label: 'Shop Reviews & Ratings', route: '/seller/reviews/shop' },
      { label: 'Services Reviews & Ratings', route: '/seller/reviews/services' },
      { label: 'Provider Reviews & Ratings', route: '/seller/reviews/providers' }
    ]
  }
];