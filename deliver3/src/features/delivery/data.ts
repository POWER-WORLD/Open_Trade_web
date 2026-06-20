import type { OpsTask } from "@/types/tasks";

export const deliveryTasks: OpsTask[] = [
  {
    id: "DLV-2041",
    type: "delivery",
    title: "Electronics batch delivery",
    reference: "ORD-92144",
    status: "assigned",
    priority: "high",
    dueAt: "2026-05-12T16:30:00Z",
    customerName: "Ayesha Malik",
    role: "delivery-agent",
    location: {
      label: "Downtown Hub",
      address: "Kensington Avenue, Block 4"
    },
    timeline: [
      { label: "Assigned", time: "08:10", status: "done" },
      { label: "Pickup", time: "10:00", status: "active" },
      { label: "Drop-off", time: "16:30", status: "pending" }
    ]
  },
  {
    id: "DLV-1988",
    type: "delivery",
    title: "Retail store replenishment",
    reference: "ORD-92012",
    status: "en_route",
    priority: "medium",
    dueAt: "2026-05-12T13:15:00Z",
    customerName: "openedtrade Retail",
    role: "delivery-agent",
    location: {
      label: "Westline Warehouse",
      address: "Industrial Zone 7"
    },
    timeline: [
      { label: "Assigned", time: "07:40", status: "done" },
      { label: "Pickup", time: "09:10", status: "done" },
      { label: "Drop-off", time: "13:15", status: "active" }
    ]
  },
  {
    id: "DLV-1977",
    type: "delivery",
    title: "Medical supplies dispatch",
    reference: "ORD-91876",
    status: "blocked",
    priority: "high",
    dueAt: "2026-05-12T18:00:00Z",
    customerName: "City Health Center",
    role: "delivery-agent",
    location: {
      label: "North Gate",
      address: "Phase 2, Route 88"
    },
    timeline: [
      { label: "Assigned", time: "06:50", status: "done" },
      { label: "Pickup", time: "11:00", status: "active" },
      { label: "Drop-off", time: "18:00", status: "pending" }
    ]
  }
];
