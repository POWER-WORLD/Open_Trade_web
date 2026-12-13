export const ROUTES = {
  login: "/login",
  updatePassword: "/update-password",
  register: "/register",
  track: "/track",
  delivery: {
    dashboard: "/delivery/dashboard",
    orders: "/delivery/orders",
    order: (id: string) => `/delivery/order/${id}`,
    history: "/delivery/history",
    cod: "/delivery/cod",
    profile: "/delivery/profile",
    earnings: "/delivery/earnings",
    notifications: "/delivery/notifications"
  },
  executor: {
    dashboard: "/executor/dashboard",
    services: "/executor/services",
    bookings: "/executor/bookings",
    workSessions: "/executor/work-sessions",
    booking: (id: string) => `/executor/booking/${id}`,
    profile: "/executor/profile",
    history: "/executor/history",
    earnings: "/executor/earnings",
    notifications: "/executor/notifications"
  }
} as const;
