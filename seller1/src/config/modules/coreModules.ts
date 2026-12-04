import { 
  LayoutDashboard, 
  BarChart3, 
  MessageSquare, 
  Star, 
  Settings, 
  User, 
  CreditCard,
  Bell,
  FileText
} from 'lucide-react';

// CORE MODULES - Visible to ALL sellers regardless of type
export const CORE_MODULES = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    route: '/seller/dashboard',
    icon: LayoutDashboard,
    section: 'Dashboard',
    permissions: ['basic', 'premium', 'enterprise'],
    description: 'Overview of your business performance',
    submenus: [
      { label: 'Overview', route: '/seller/dashboard' },
      { label: 'Quick Stats', route: '/seller/stats' }
    ]
  },
  {
    id: 'financial',
    label: 'Financial Management',
    route: '/seller/payments',
    icon: CreditCard,
    section: 'Financial',
    permissions: ['basic', 'premium', 'enterprise'],
    description: 'Earnings, transactions, and payouts',
    submenus: [
      { label: 'Earnings', route: '/seller/payments' },
      { label: 'Transactions', route: '/seller/payments/transactions' },
      { label: 'Payout Requests', route: '/seller/payments/payouts' },
      { label: 'Payment Settings', route: '/seller/payments/settings' }
    ]
  },
  {
    id: 'analytics',
    label: 'Analytics & Reports',
    route: '/seller/analytics',
    icon: BarChart3,
    section: 'Performance',
    permissions: ['basic', 'premium', 'enterprise'],
    description: 'Revenue analytics and performance metrics',
    submenus: [
      { label: 'Revenue Analytics', route: '/seller/analytics' },
      { label: 'Performance Metrics', route: '/seller/analytics/performance' },
      { label: 'Reports', route: '/seller/reports' }
    ]
  },
  {
    id: 'communication',
    label: 'Communication',
    route: '/seller/messages',
    icon: MessageSquare,
    section: 'Communication',
    permissions: ['basic', 'premium', 'enterprise'],
    description: 'Messages and notifications',
    submenus: [
      { label: 'Messages', route: '/seller/messages' },
      { label: 'Notifications', route: '/seller/notifications' },
      { label: 'Customer Inquiries', route: '/seller/inquiries' }
    ]
  },
  // {
  //   id: 'reviews',
  //   label: 'Reviews & Ratings',
  //   route: '/seller/reviews/shop',
  //   icon: Star,
  //   section: 'Reputation',
  //   permissions: ['basic', 'premium', 'enterprise'],
  //   description: 'Customer reviews and ratings',
  //   submenus: [
  //     { label: 'Shop Reviews & Ratings', route: '/seller/reviews/shop' }
  //   ]
  // },
  {
    id: 'review',
    label: 'Account Review',
    route: '/seller/account-review',
    icon: Settings,
    section: 'Account',
    permissions: ['basic', 'premium', 'enterprise'],
    description: 'Profile and account settings',
  },
  {
    id: 'account',
    label: 'Account Management',
    route: '/seller/settings',
    icon: User,
    section: 'Account',
    permissions: ['basic', 'premium', 'enterprise'],
    description: 'Profile, documents, and settings',
    submenus: [
      { label: 'Profile Information', route: '/seller/settings/Profileinfo' },
      { label: 'Space / Shop Information', route: '/seller/settings/SpaceShopinfo' },
      { label: 'Business Details', route: '/seller/settings/business' },
      { label: 'Bank Details', route: '/seller/settings/bank' },
      { label: 'Security', route: '/seller/settings/security' }
    ]
  }
];