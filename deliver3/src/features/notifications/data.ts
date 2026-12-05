import type { OpsRole } from "@/types/auth";

export const notifications: Array<{
  id: string;
  role: OpsRole;
  categories: string[];
  subcategories: string[];
  title: string;
  location: string;
  time: string;
}> = [
  {
    id: "notif-delivery-1",
    role: "delivery-agent",
    categories: ["Route update"],
    subcategories: [],
    title: "Dock 12 pickup rescheduled to 14:00",
    location: "Warehouse Sector B",
    time: "2026-05-12T08:40:00Z"
  },
  {
    id: "notif-delivery-2",
    role: "delivery-agent",
    categories: ["Proof required"],
    subcategories: [],
    title: "Photo proof needed for ORD-92144",
    location: "Downtown Hub",
    time: "2026-05-12T09:10:00Z"
  },
  {
    id: "notif-service-1",
    role: "service-executor",
    categories: ["Client note"],
    subcategories: [],
    title: "HVAC unit access card ready at reception",
    location: "Cobalt Towers",
    time: "2026-05-12T08:20:00Z"
  },
  {
    id: "notif-service-2",
    role: "service-executor",
    categories: ["Quality check"],
    subcategories: [],
    title: "Complete checklist before closing BKG-50976",
    location: "openedtrade HQ",
    time: "2026-05-12T09:30:00Z"
  }
];
