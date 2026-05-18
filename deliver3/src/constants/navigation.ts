import type { LucideIcon } from "lucide-react";
import {
  Bell,
  ClipboardList,
  CreditCard,
  Gauge,
  History,
  Package,
  DollarSign,
  UserCircle,
  Wallet,
  Wrench
} from "lucide-react";

import { ROUTES } from "@/constants/routes";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

export const deliveryNavigation: NavItem[] = [
  { label: "Dashboard", href: ROUTES.delivery.dashboard, icon: Gauge },
  { label: "Active Deliveries", href: ROUTES.delivery.orders, icon: Package },
  { label: "Delivery History", href: ROUTES.delivery.history, icon: History },
  { label: "COD Management", href: ROUTES.delivery.cod, icon: Wallet },
  { label: "Earnings", href: ROUTES.delivery.earnings, icon: CreditCard },
  { label: "Notifications", href: ROUTES.delivery.notifications, icon: Bell },
  { label: "Profile & Availability", href: ROUTES.delivery.profile, icon: UserCircle }
];

export const executorNavigation: NavItem[] = [
  { label: "Dashboard", href: ROUTES.executor.dashboard, icon: Gauge },
  { label: "Assigned Services", href: ROUTES.executor.services, icon: ClipboardList },
  { label: "Work Sessions", href: ROUTES.executor.workSessions, icon: Wrench },
  { label: "Service History", href: ROUTES.executor.history, icon: History },
  { label: "Earnings", href: ROUTES.executor.earnings, icon: DollarSign },
  { label: "Notifications", href: ROUTES.executor.notifications, icon: Bell },
  { label: "Profile & Availability", href: ROUTES.executor.profile, icon: UserCircle }
];

export const navCategoryLabel = {
  "delivery-agent": "Delivery Ops",
  "service-executor": "Service Ops"
} as const;

export const navCategoryIcon = {
  "delivery-agent": Package,
  "service-executor": Wrench
} as const;
