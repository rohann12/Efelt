"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import useSWR from "swr";
import { Search } from "lucide-react";
import { OrderStatusBadge, STATUS_LABELS } from "@/components/OrderStatusBadge";
import { Button } from "@/components/ui/button";
import { Card, Skeleton } from "@/components/ui/card";
import { Input } from "@/components/ui/form-controls";
import { useDebounce } from "@/hooks/useDebounce";
import { getData } from "@/lib/api";
import { cn, formatDate, formatMoney } from "@/lib/utils";
import type { AdminOrderRow, OrderStatus, Paginated } from "@/types";

const FILTERS: (OrderStatus | "")[] = ["", "pending", "confirmed", "shipped", "delivered", "cancelled"];

function OrdersList() {
  const router = useRouter();
  const status = (useSearchParams().get("status") ?? "") as OrderStatus | "";
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const debounced = useDebounce(q, 300);

  const qs = new URLSearchParams({ page: String(page), limit: "20" });
  if (status) qs.set("status", status);
  if (debounced) qs.set("q", debounced);
  const { data } = useSWR<Paginated<AdminOrderRow>>(`/admin/orders?${qs}`, getData, {
    keepPreviousData: true,
    refreshInterval: 30_000,
  });

  return (
    <div className="grid gap-5">
      <h1 className="text-3xl font-semibold">Orders</h1>

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex flex-wrap gap-1 rounded-lg border bg-card p-1">
          {FILTERS.map((s) => (
            <button
              key={s || "all"}
              onClick={() => {
                setPage(1);
                router.replace(s ? `/admin/orders?status=${s}` : "/admin/orders");
              }}
              className={cn(
                "rounded-md px-3 py-1.5 text-sm font-semibold transition",
                status === s ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent",
              )}
            >
              {s ? STATUS_LABELS[s] : "All"}
            </button>
          ))}
        </div>
        <div className="relative w-full max-w-xs">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Order no., phone or name"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
          />
        </div>
      </div>

      <Card className="overflow-x-auto">
        <table className="w-full min-w-[680px] text-sm">
          <thead className="border-b text-left text-xs text-muted-foreground uppercase">
            <tr>
              <th className="p-3">Order</th>
              <th className="p-3">Date</th>
              <th className="p-3">Customer</th>
              <th className="p-3">Items</th>
              <th className="p-3">Total</th>
              <th className="p-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {!data
              ? Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={6} className="p-3">
                      <Skeleton className="h-8" />
                    </td>
                  </tr>
                ))
              : data.items.map((o) => (
                  <tr
                    key={o.id}
                    className="cursor-pointer border-b last:border-0 hover:bg-muted/50"
                    onClick={() => router.push(`/admin/orders/${o.id}`)}
                  >
                    <td className="p-3 font-semibold">
                      <Link href={`/admin/orders/${o.id}`} className="hover:text-primary">
                        {o.orderNumber}
                      </Link>
                    </td>
                    <td className="p-3 whitespace-nowrap text-muted-foreground">{formatDate(o.createdAt, true)}</td>
                    <td className="p-3">
                      <p className="font-semibold">{o.customerName ?? "—"}</p>
                      <p className="text-xs text-muted-foreground">{o.customerPhone}</p>
                    </td>
                    <td className="p-3">{o.itemCount}</td>
                    <td className="p-3 font-semibold">{formatMoney(o.total)}</td>
                    <td className="p-3">
                      <OrderStatusBadge status={o.status} />
                    </td>
                  </tr>
                ))}
            {data?.items.length === 0 && (
              <tr>
                <td colSpan={6} className="p-10 text-center text-muted-foreground">
                  No orders here yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>

      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-end gap-3">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            Previous
          </Button>
          <span className="text-sm text-muted-foreground">
            {page} / {data.totalPages}
          </span>
          <Button variant="outline" size="sm" disabled={page >= data.totalPages} onClick={() => setPage((p) => p + 1)}>
            Next
          </Button>
        </div>
      )}
    </div>
  );
}

export default function AdminOrdersPage() {
  return (
    <Suspense>
      <OrdersList />
    </Suspense>
  );
}
