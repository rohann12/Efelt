import { Badge } from "@/components/ui/card";
import type { OrderStatus } from "@/types";

const TONES: Record<OrderStatus, "warning" | "info" | "primary" | "success" | "danger"> = {
  pending: "warning",
  confirmed: "info",
  shipped: "primary",
  delivered: "success",
  cancelled: "danger",
};

export const STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <Badge tone={TONES[status]}>{STATUS_LABELS[status]}</Badge>;
}

const STEPS: OrderStatus[] = ["pending", "confirmed", "shipped", "delivered"];

export function OrderProgress({ status }: { status: OrderStatus }) {
  if (status === "cancelled") return null;
  const current = STEPS.indexOf(status);
  return (
    <ol className="grid grid-cols-4 gap-2">
      {STEPS.map((s, i) => (
        <li key={s} className="grid gap-1.5">
          <span className={`h-1.5 rounded-full ${i <= current ? "bg-primary" : "bg-muted"}`} />
          <span className={`text-xs ${i <= current ? "font-semibold" : "text-muted-foreground"}`}>
            {STATUS_LABELS[s]}
          </span>
        </li>
      ))}
    </ol>
  );
}
