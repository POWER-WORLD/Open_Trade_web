import { faker } from '@faker-js/faker';

// Set seed for consistent UI rendering
faker.seed(123);

export interface RevenueRecord {
  date: string;
  revenue: number;
  orders: number;
  bookings: number;
  averageValue: number;
}

export interface CategorySalesRecord {
  name: string;
  value: number;
  revenue: number;
}

export interface PerformanceMetricRecord {
  date: string;
  conversionRate: number;
  visitors: number;
  cac: number;
  satisfaction: number;
}

export interface BestsellerRecord {
  id: string;
  name: string;
  sku: string;
  category: string;
  price: number;
  quantitySold: number;
  totalRevenue: number;
  rating: number;
  stockStatus: 'In Stock' | 'Low Stock' | 'Out of Stock';
}

export interface InventoryMovementRecord {
  date: string;
  restocked: number;
  sold: number;
}

export interface RestockPlannerItem {
  id: string;
  name: string;
  sku: string;
  currentStock: number;
  minThreshold: number;
  recommendedOrder: number;
  supplierLeadTimeDays: number;
}

export interface AbandonedCartRecord {
  id: string;
  customerEmail: string;
  itemsCount: number;
  totalValue: number;
  abandonedAt: string;
  recoveryStatus: 'Pending' | 'Email Sent' | 'Recovered';
  items: string[];
}

export interface CancellationRecord {
  id: string;
  clientName: string;
  serviceName: string;
  date: string;
  status: 'Cancelled' | 'Rescheduled';
  reason: string;
  refundAmount: number;
}

export interface LoyalClientRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  totalBookings: number;
  totalSpent: number;
  lastBookingDate: string;
  retentionScore: number; // out of 100
}

// Helper: parse date range to get start date
const getStartDate = (range: string, from?: string): Date => {
  const now = new Date();
  if (range === '7d') {
    return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  }
  if (range === '30d') {
    return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  }
  if (range === '90d') {
    return new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
  }
  if (range === 'custom' && from) {
    return new Date(from);
  }
  // Default to 30 days
  return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
};

// Helper: generate dates array between start and end
const generateDates = (startDate: Date, endDate: Date): Date[] => {
  const dates: Date[] = [];
  const current = new Date(startDate.getTime());
  while (current <= endDate) {
    dates.push(new Date(current.getTime()));
    current.setDate(current.getDate() + 1);
  }
  return dates;
};

export const getRevenueData = (range: string, from?: string, to?: string): RevenueRecord[] => {
  const start = getStartDate(range, from);
  const end = to ? new Date(to) : new Date();
  const dates = generateDates(start, end);

  return dates.map((d, index) => {
    const dayOfWeek = d.getDay();
    // Weekends generally have slightly different volume
    const multiplier = dayOfWeek === 0 || dayOfWeek === 6 ? 1.3 : 0.95;
    
    // Create organic growth trend
    const trendFactor = 1 + (index / dates.length) * 0.15;
    
    const revenue = Math.round(
      (faker.number.int({ min: 800, max: 2500 }) * multiplier * trendFactor * 100) / 100
    );
    const orders = faker.number.int({ min: 10, max: 40 });
    const bookings = faker.number.int({ min: 5, max: 15 });
    const averageValue = Math.round((revenue / (orders + bookings)) * 100) / 100;

    return {
      date: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      revenue,
      orders,
      bookings,
      averageValue
    };
  });
};

export const getCategorySalesData = (isServices: boolean): CategorySalesRecord[] => {
  if (isServices) {
    return [
      { name: 'Consulting', value: 35, revenue: 15400 },
      { name: 'Custom Setup & Installation', value: 25, revenue: 11000 },
      { name: 'Repair & Maintenance', value: 20, revenue: 8800 },
      { name: 'Design Services', value: 12, revenue: 5280 },
      { name: 'Training & Support', value: 8, revenue: 3520 }
    ];
  } else {
    return [
      { name: 'Electronics & Gadgets', value: 40, revenue: 24500 },
      { name: 'Fashion & Apparel', value: 25, revenue: 15300 },
      { name: 'Home & Kitchen', value: 15, revenue: 9200 },
      { name: 'Beauty & Personal Care', value: 12, revenue: 7360 },
      { name: 'Books & Stationery', value: 8, revenue: 4900 }
    ];
  }
};

export const getPerformanceMetrics = (range: string, from?: string, to?: string): PerformanceMetricRecord[] => {
  const start = getStartDate(range, from);
  const end = to ? new Date(to) : new Date();
  const dates = generateDates(start, end);

  return dates.map((d, index) => {
    const trendFactor = 1 + (index / dates.length) * 0.08;
    const visitors = faker.number.int({ min: 1500, max: 4000 });
    const conversionRate = Math.round((faker.number.float({ min: 1.8, max: 3.5 }) * trendFactor * 100)) / 100;
    const cac = Math.round((faker.number.float({ min: 12, max: 18 }) * (2 - trendFactor) * 100)) / 100;
    const satisfaction = Math.round(faker.number.float({ min: 4.3, max: 4.9 }) * 10) / 10;

    return {
      date: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      conversionRate,
      visitors,
      cac,
      satisfaction
    };
  });
};

export const getBestsellersData = (isServices: boolean): BestsellerRecord[] => {
  const suffix = isServices ? ' Service' : '';
  const names = isServices
    ? [
        'Enterprise IT Consulting',
        'Full Stack Web Development',
        'Cloud Server Infrastructure Setup',
        'Brand Identity & UI Design Package',
        '1-on-1 Agile Coaching Workshops',
        'Advanced Database Administration',
        'API Integration & Development'
      ]
    : [
        'Pro Wireless Ergonomic Keyboard',
        'UltraHD 4K Noise-Canceling Webcam',
        'Aluminum Vertical Laptop Stand',
        'USB-C Multi-Port Hub (8-in-1)',
        'Leather Desk Pad Protector',
        'Premium Adjustable Laptop Arm',
        'Ergonomic Lumbar Support Cushion'
      ];

  const categories = isServices
    ? ['Consulting', 'Development', 'Infrastructure', 'Design', 'Coaching', 'Database', 'Development']
    : ['Electronics', 'Electronics', 'Office Supplies', 'Electronics', 'Office Supplies', 'Office Supplies', 'Health & Comfort'];

  return names.map((name, i) => {
    const qty = faker.number.int({ min: 80 - i * 10, max: 350 - i * 30 });
    const price = faker.number.int({ min: 40, max: 350 });
    const totalRev = qty * price;
    const rating = Math.round(faker.number.float({ min: 4.4, max: 5.0 }) * 10) / 10;
    const stockStatus = i === 2 ? 'Low Stock' : i === 5 ? 'Out of Stock' : 'In Stock';

    return {
      id: `${isServices ? 'SRV' : 'PRD'}-${2000 + i}`,
      name,
      sku: `SKU-${faker.string.alphanumeric(6).toUpperCase()}`,
      category: categories[i],
      price,
      quantitySold: qty,
      totalRevenue: totalRev,
      rating,
      stockStatus
    };
  });
};

export const getInventoryMovement = (range: string, from?: string, to?: string): InventoryMovementRecord[] => {
  const start = getStartDate(range, from);
  const end = to ? new Date(to) : new Date();
  const dates = generateDates(start, end);

  return dates.map(d => ({
    date: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    restocked: faker.number.int({ min: 0, max: 1 }) > 0.75 ? faker.number.int({ min: 50, max: 200 }) : 0,
    sold: faker.number.int({ min: 10, max: 60 })
  }));
};

export const getRestockPlanner = (): RestockPlannerItem[] => {
  const items = [
    { name: 'Pro Wireless Ergonomic Keyboard', min: 25 },
    { name: 'UltraHD 4K Noise-Canceling Webcam', min: 20 },
    { name: 'USB-C Multi-Port Hub (8-in-1)', min: 35 },
    { name: 'Premium Adjustable Laptop Arm', min: 15 }
  ];

  return items.map((item, i) => {
    const current = faker.number.int({ min: 2, max: item.min - 1 });
    return {
      id: `PRD-${2020 + i}`,
      name: item.name,
      sku: `SKU-LOW-${faker.string.alphanumeric(4).toUpperCase()}`,
      currentStock: current,
      minThreshold: item.min,
      recommendedOrder: item.min * 3 - current,
      supplierLeadTimeDays: faker.number.int({ min: 3, max: 14 })
    };
  });
};

export const getAbandonedCarts = (): AbandonedCartRecord[] => {
  return Array.from({ length: 8 }).map((_, i) => {
    const val = parseFloat(faker.commerce.price({ min: 45, max: 350 }));
    const count = faker.number.int({ min: 1, max: 4 });
    const recovery = faker.helpers.arrayElement(['Pending', 'Email Sent', 'Recovered']) as any;
    
    return {
      id: `CRT-${8000 + i}`,
      customerEmail: faker.internet.email(),
      itemsCount: count,
      totalValue: val,
      abandonedAt: faker.date.recent({ days: 3 }).toLocaleString(),
      recoveryStatus: recovery,
      items: Array.from({ length: count }).map(() => faker.commerce.productName())
    };
  });
};

export const getCancellationsData = (): CancellationRecord[] => {
  const cancellationReasons = [
    'Schedule conflict / client requested reschedule',
    'Personal emergency',
    'Provider unavailable',
    'No longer needed by client',
    'Incorrect package selected'
  ];

  const services = [
    'Enterprise IT Consulting',
    'Full Stack Web Development',
    'Brand Identity Design',
    'Database Maintenance'
  ];

  return Array.from({ length: 6 }).map((_, i) => {
    const isCancelled = faker.number.int({ min: 0, max: 1 }) === 1;
    return {
      id: `BK-EX-${9000 + i}`,
      clientName: faker.person.fullName(),
      serviceName: services[i % services.length],
      date: faker.date.recent({ days: 5 }).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
      status: isCancelled ? 'Cancelled' : 'Rescheduled',
      reason: cancellationReasons[i % cancellationReasons.length],
      refundAmount: isCancelled ? faker.number.int({ min: 50, max: 200 }) : 0
    };
  });
};

export const getLoyalClients = (): LoyalClientRecord[] => {
  return Array.from({ length: 8 }).map((_, i) => {
    const bookings = faker.number.int({ min: 5, max: 28 - i * 2 });
    const spent = bookings * faker.number.int({ min: 80, max: 150 });
    
    return {
      id: `CL-${3000 + i}`,
      name: faker.person.fullName(),
      email: faker.internet.email(),
      phone: faker.phone.number(),
      totalBookings: bookings,
      totalSpent: spent,
      lastBookingDate: faker.date.recent({ days: 15 }).toLocaleDateString(),
      retentionScore: faker.number.int({ min: 80 - i * 3, max: 99 })
    };
  });
};
