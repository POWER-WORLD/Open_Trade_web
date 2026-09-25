import { 
  Package, 
  ShoppingCart, 
  Truck, 
  Tag, 
  TrendingUp, 
  Warehouse,
  Star,
  Users
} from 'lucide-react';

// GOODS-SPECIFIC MODULES - Only visible for space_type = 'goods' or 'hybrid'
export const GOODS_MODULES = [
  // SALES MANAGEMENT - Orders
  {
    id: 'orders',
    label: 'Orders',
    route: '/seller/orders',
    icon: ShoppingCart,
    section: 'Sales Management',
    permissions: ['basic', 'premium', 'enterprise'],
    description: 'Manage product orders'
  },
  // SALES MANAGEMENT - Customers
  {
    id: 'customers',
    label: 'Customers',
    route: '/seller/customers',
    icon: Users,
    section: 'Sales Management',
    permissions: ['basic', 'premium', 'enterprise'],
    description: 'Manage customer relationships'
  },
  // CATALOG - Product Management
  {
    id: 'products',
    label: 'Product Management',
    route: '/seller/products',
    icon: Package,
    section: 'Catalog',
    permissions: ['basic', 'premium', 'enterprise'],
    description: 'Manage your products',
    submenus: [
      { label: 'All Products', route: '/seller/products' },
      { label: 'Add Product', route: '/seller/products/add' }
    ]
  },
  // OPERATIONS - Inventory
  {
    id: 'inventory',
    label: 'Inventory Management',
    route: '/seller/inventory',
    icon: Warehouse,
    section: 'Operations',
    permissions: ['basic', 'premium', 'enterprise'],
    description: 'Stock and warehouse management',
    submenus: [
      { label: 'Price and Inventory Management', route: '/seller/inventory' },
      { label: 'Warehouse Management', route: '/seller/warehouse', feature: 'warehouse_management' },
      { label: 'SKU Management', route: '/seller/inventory/sku' }
    ]
  },
  // OPERATIONS - Shipping
  {
    id: 'shipping',
    label: 'Shipping & Delivery',
    route: '/seller/shipping',
    icon: Truck,
    section: 'Operations',
    permissions: ['basic', 'premium', 'enterprise'],
    description: 'Manage shipping and delivery',
    submenus: [
      { label: 'Shipping Settings', route: '/seller/shipping' },
      { label: 'Delivery Partners', route: '/seller/shipping/partners' },
      { label: 'Tracking', route: '/seller/shipping/tracking' },
      { label: 'Return Management', route: '/seller/shipping/returns' }
    ]
  },
  // MARKETING - Promotions
  {
    id: 'promotions',
    label: 'Discounts & Promotions',
    route: '/seller/promotions',
    icon: Tag,
    section: 'Marketing',
    permissions: ['basic', 'premium', 'enterprise'],
    description: 'Create coupons and campaigns',
    submenus: [
      { label: 'Create Coupons', route: '/seller/promotions/coupons' },
      { label: 'Flash Sales', route: '/seller/promotions/flash-sales' },
      { label: 'Campaigns', route: '/seller/promotions/campaigns' },
      { label: 'Offer Management', route: '/seller/promotions' }
    ]
  },
  // PERFORMANCE - Product Analytics
  {
    id: 'product_performance',
    label: 'Product Performance',
    route: '/seller/analytics/products',
    icon: TrendingUp,
    section: 'Performance',
    permissions: ['basic', 'premium', 'enterprise'],
    description: 'Product sales analytics',
    submenus: [
      { label: 'Best Selling Products', route: '/seller/analytics/products/bestsellers' },
      { label: 'Inventory Movement', route: '/seller/analytics/products/movement' },
      { label: 'Abandoned Cart', route: '/seller/analytics/products/cart' }
    ]
  },
  // REPUTATION - Product Reviews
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
      { label: 'Products Reviews & Ratings', route: '/seller/reviews/products' }
    ]
  }
];