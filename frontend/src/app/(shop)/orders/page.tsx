"use client";

import Link from "next/link";
import useSWR from "swr";
import { ChevronRight, Package } from "lucide-react";
import { OrderStatusBadge } from "@/components/OrderStatusBadge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/card";
import { useRequireAuth } from "@/hooks/useAuth";
import { getData } from "@/lib/api";
import { formatDate, formatMoney } from "@/lib/utils";
import type { Order } from "@/types";

export default function OrdersPage() {
  const { ready } = useRequireAuth();
  const { data: orders } = useSWR<Order[]>(ready ? "/orders" : null, getData);

  return (
    <div className="container-page max-w-3xl py-8 sm:py-10">
      <h1 className="mb-6 text-3xl font-semibold sm:text-4xl">My orders</h1>
      {!orders ? (
        <div className="grid gap-3">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
      ) : orders.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl border border-dashed py-14 text-center">
          <Package className="size-10 text-muted-foreground" />
          <p className="mt-3 font-semibold">No orders yet</p>
          <Button asChild className="mt-4">
            <Link href="/shop">Start shopping</Link>
          </Button>
        </div>
      ) : (
        <ul className="grid gap-3">
          {orders.map((o) => (
            <li key={o.id}>
              <Link
                href={`/orders/${o.id}`}
                className="flex items-center gap-4 rounded-xl border bg-card p-4 transition hover:border-foreground/30"
              >
                <div className="flex -space-x-3">
                  {o.items.slice(0, 3).map((i) => (
                    <div key={i.id} className="size-12 overflow-hidden rounded-lg border-2 border-card bg-muted">
                      {i.imageUrl && <img src={i.imageUrl} alt="" className="size-full object-cover" />}
                    </div>
                  ))}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{o.orderNumber}</span>
                    <OrderStatusBadge status={o.status} />
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {formatDate(o.createdAt)} · {o.items.reduce((s, i) => s + i.quantity, 0)} items ·{" "}
                    {formatMoney(o.total)}
                  </p>
                </div>
                <ChevronRight className="size-5 text-muted-foreground" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
