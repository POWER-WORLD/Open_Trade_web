import type { DeliveryOrderSummary } from "@/types/delivery";
import { DeliveryStatusBadge } from "@/components/delivery/DeliveryStatusBadge";
import { WorkforceHistoryTable } from "@/components/workforce/WorkforceHistoryTable";
import { ROUTES } from "@/constants/routes";
import { formatShortDate } from "@/lib/utils";

interface DeliveryHistoryTableProps {
  orders: DeliveryOrderSummary[];
}

export function DeliveryHistoryTable({ orders }: DeliveryHistoryTableProps) {
  return (
    <WorkforceHistoryTable
      columnHeaders={["Delivery", "Route", "Payment", "COD", "Updated"]}
      rows={orders.map((order) => ({
        id: order.order_id,
        href: ROUTES.delivery.order(order.order_id),
        primaryLabel: order.order_id,
        secondaryLabel: order.buyerName,
        columns: [
          { label: "Route", value: order.pickupLocation?.label ?? "Dispatch hub" },
          { label: "Payment", value: order.paymentType.toUpperCase() },
          { label: "COD", value: `₹${order.codAmount.toFixed(2)}` },
          { label: "Updated", value: formatShortDate(order.updatedAt) },
        ],
        priorityLabel: `Priority ${order.priority}`,
        statusBadge: <DeliveryStatusBadge status={order.status} />,
        openLabel: "Open Delivery",
      }))}
    />
  );
}