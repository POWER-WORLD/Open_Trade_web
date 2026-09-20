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
  retentionScore: number;
}

export const getRevenueData = (_range?: string, _from?: string, _to?: string): RevenueRecord[] => {
  return [];
};

export const getCategorySalesData = (_isServices?: boolean): CategorySalesRecord[] => {
  return [];
};

export const getPerformanceMetrics = (_range?: string, _from?: string, _to?: string): PerformanceMetricRecord[] => {
  return [];
};

export const getBestsellersData = (_isServices?: boolean): BestsellerRecord[] => {
  return [];
};

export const getInventoryMovement = (_range?: string, _from?: string, _to?: string): InventoryMovementRecord[] => {
  return [];
};

export const getRestockPlanner = (): RestockPlannerItem[] => {
  return [];
};

export const getAbandonedCarts = (): AbandonedCartRecord[] => {
  return [];
};

export const getCancellationsData = (): CancellationRecord[] => {
  return [];
};

export const getLoyalClients = (): LoyalClientRecord[] => {
  return [];
};
