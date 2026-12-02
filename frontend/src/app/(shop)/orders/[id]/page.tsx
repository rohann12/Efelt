"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import useSWR from "swr";
import { toast } from "sonner";
import { ArrowLeft, PartyPopper } from "lucide-react";
import { AddressText } from "@/components/AddressForm";
import { OrderItems } from "@/components/OrderItems";
import { OrderProgress, OrderStatusBadge } from "@/components/OrderStatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, Skeleton } from "@/components/ui/card";
import { useRequireAuth } from "@/hooks/useAuth";
import { errorMessage, getData, postData } from "@/lib/api";
import { formatDate, formatMoney } from "@/lib/utils";
import type { Order } from "@/types";

function OrderDetail() {
  const { id } = useParams<{ id: string }>();
  const justPlaced = useSearchParams().get("placed") === "1";
  const { ready } = useRequireAuth();
  const { data: order, error, mutate } = useSWR<Order>(ready ? `/orders/${id}` : null, getData);
  const [cancelling, setCancelling] = useState(false);

  async function cancel() {
    if (!confirm("Cancel this order?")) return;
    setCancelling(true);
    try {
      await mutate(await postData<Order>(`/orders/${id}/cancel`), { revalidate: false });
      toast.success("Order cancelled");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setCancelling(false);
    }
  }

  if (error) {
    return (
      <div className="container-page py-20 text-center">
        <h1 className="text-2xl font-semibold">Order not found</h1>
        <Button asChild variant="link">
          <Link href="/orders">Back to my orders</Link>
        </Button>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="container-page grid max-w-3xl gap-4 py-10">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  return (
    <div className="container-page grid max-w-3xl gap-6 py-8 sm:py-10">
      <Link href="/orders" className="flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> My orders
      </Link>

      {justPlaced && order.status === "pending" && (
        <div className="stitch flex items-start gap-3 rounded-xl bg-secondary p-5 text-secondary-foreground">
          <PartyPopper className="mt-0.5 size-6 shrink-0" />
          <div>
            <p className="font-display text-lg font-semibold">Thank you! Your order is placed.</p>
            <p className="text-sm">
              We&apos;ll confirm it shortly. Please keep {formatMoney(order.total)} ready for cash on delivery.
            </p>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold sm:text-3xl">Order {order.orderNumber}</h1>
          <p className="text-sm text-muted-foreground">Placed {formatDate(order.createdAt, true)}</p>
        </div>
        <OrderStatusBadge status={order.status} />
      </div>

      <OrderProgress status={order.status} />

      <Card>
        <CardHeader>
          <CardTitle>Items</CardTitle>
        </CardHeader>
        <CardContent>
          <OrderItems order={order} />
        </CardContent>
      </Card>

      <div className="grid gap-6 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Delivery to</CardTitle>
          </CardHeader>
          <CardContent>
            <AddressText address={order.shippingAddress} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Payment</CardTitle>
          </CardHeader>
          <CardContent className="text-sm">
            <p className="font-semibold">Cash on delivery</p>
            <p className="text-muted-foreground">{order.paymentStatus === "paid" ? "Paid" : "To be paid on delivery"}</p>
            {order.note && (
              <>
                <p className="mt-3 font-semibold">Your note</p>
                <p className="whitespace-pre-line text-muted-foreground">{order.note}</p>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {order.status === "pending" && (
        <div>
          <Button variant="outline" onClick={cancel} loading={cancelling}>
            Cancel order
          </Button>
        </div>
      )}
    </div>
  );
}

export default function OrderDetailPage() {
  return (
    <Suspense>
      <OrderDetail />
    </Suspense>
  );
}
