export const ROUTES = {
  login: "/login",
  delivery: {
    dashboard: "/delivery/dashboard",
    orders: "/delivery/orders",
    order: (id: string) => `/delivery/order/${id}`,
    profile: "/delivery/profile",
    earnings: "/delivery/earnings",
    notifications: "/delivery/notifications"
  },
  executor: {
    dashboard: "/executor/dashboard",
    bookings: "/executor/bookings",
    booking: (id: string) => `/executor/booking/${id}`,
    profile: "/executor/profile",
    history: "/executor/history",
    notifications: "/executor/notifications"
  }
} as const;
