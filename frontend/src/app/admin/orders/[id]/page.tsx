"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import useSWR from "swr";
import { toast } from "sonner";
import { ArrowLeft, Phone } from "lucide-react";
import { AddressText } from "@/components/AddressForm";
import { OrderItems } from "@/components/OrderItems";
import { OrderProgress, OrderStatusBadge, STATUS_LABELS } from "@/components/OrderStatusBadge";
import { Button } from "@/components/ui/button";
import { Badge, Card, CardContent, CardHeader, CardTitle, Skeleton } from "@/components/ui/card";
import { errorMessage, getData, patchData } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import type { Order, OrderStatus } from "@/types";

/** Mirrors the backend's allowed transitions. */
const NEXT: Record<OrderStatus, OrderStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};

const ACTION_LABEL: Partial<Record<OrderStatus, string>> = {
  confirmed: "Confirm order",
  shipped: "Mark as shipped",
  delivered: "Mark as delivered (cash received)",
  cancelled: "Cancel order",
};

export default function AdminOrderPage() {
  const { id } = useParams<{ id: string }>();
  const { data: order, error, mutate } = useSWR<Order>(`/admin/orders/${id}`, getData);
  const [busy, setBusy] = useState<OrderStatus | null>(null);

  async function setStatus(status: OrderStatus) {
    if (status === "cancelled" && !confirm("Cancel this order? Stock will be put back.")) return;
    setBusy(status);
    try {
      await mutate(await patchData<Order>(`/admin/orders/${id}/status`, { status }), { revalidate: false });
      toast.success(`Order ${STATUS_LABELS[status].toLowerCase()}`);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  if (error) return <p className="text-muted-foreground">Order not found.</p>;
  if (!order) return <Skeleton className="h-96" />;

  return (
    <div className="grid max-w-5xl gap-6">
      <Link href="/admin/orders" className="flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Orders
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-3 text-3xl font-semibold">
            {order.orderNumber} <OrderStatusBadge status={order.status} />
          </h1>
          <p className="text-sm text-muted-foreground">Placed {formatDate(order.createdAt, true)}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {NEXT[order.status].map((s) => (
            <Button
              key={s}
              variant={s === "cancelled" ? "outline" : "default"}
              className={s === "cancelled" ? "text-destructive" : undefined}
              loading={busy === s}
              disabled={busy !== null}
              onClick={() => setStatus(s)}
            >
              {ACTION_LABEL[s]}
            </Button>
          ))}
        </div>
      </div>

      <OrderProgress status={order.status} />

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Card>
          <CardHeader>
            <CardTitle>Items</CardTitle>
          </CardHeader>
          <CardContent>
            <OrderItems order={order} />
          </CardContent>
        </Card>

        <div className="grid content-start gap-6">
          {order.customer && (
            <Card>
              <CardHeader>
                <CardTitle>Customer</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-1 text-sm">
                <p className="font-semibold">{order.customer.name ?? "—"}</p>
                <a href={`tel:${order.customer.phone}`} className="flex items-center gap-1 text-primary hover:underline">
                  <Phone className="size-3.5" /> {order.customer.phone}
                </a>
                {order.customer.email && <p className="text-muted-foreground">{order.customer.email}</p>}
              </CardContent>
            </Card>
          )}
          <Card>
            <CardHeader>
              <CardTitle>Ship to</CardTitle>
            </CardHeader>
            <CardContent>
              <AddressText address={order.shippingAddress} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Payment</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-2 text-sm">
              <p>Cash on delivery</p>
              <Badge tone={order.paymentStatus === "paid" ? "success" : "warning"} className="w-fit">
                {order.paymentStatus === "paid" ? "Paid" : "Not yet paid"}
              </Badge>
            </CardContent>
          </Card>
          {order.note && (
            <Card>
              <CardHeader>
                <CardTitle>Customer note</CardTitle>
              </CardHeader>
              <CardContent className="text-sm whitespace-pre-line">{order.note}</CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
