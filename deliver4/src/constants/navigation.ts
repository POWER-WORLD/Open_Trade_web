import type { LucideIcon } from "lucide-react";
import {
  Bell,
  ClipboardList,
  CreditCard,
  Gauge,
  History,
  Package,
  UserCircle,
  Wrench
} from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

export const deliveryNavigation: NavItem[] = [
  { label: "Dashboard", href: "/delivery/dashboard", icon: Gauge },
  { label: "Orders", href: "/delivery/orders", icon: Package },
  { label: "Earnings", href: "/delivery/earnings", icon: CreditCard },
  { label: "Notifications", href: "/delivery/notifications", icon: Bell },
  { label: "Profile", href: "/delivery/profile", icon: UserCircle }
];

export const executorNavigation: NavItem[] = [
  { label: "Dashboard", href: "/executor/dashboard", icon: Gauge },
  { label: "Bookings", href: "/executor/bookings", icon: ClipboardList },
  { label: "History", href: "/executor/history", icon: History },
  { label: "Notifications", href: "/executor/notifications", icon: Bell },
  { label: "Profile", href: "/executor/profile", icon: UserCircle }
];

export const navCategoryLabel = {
  "delivery-agent": "Delivery Ops",
  "service-executor": "Service Ops"
} as const;

export const navCategoryIcon = {
  "delivery-agent": Package,
  "service-executor": Wrench
} as const;
