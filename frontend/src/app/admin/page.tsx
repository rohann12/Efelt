"use client";

import Link from "next/link";
import useSWR from "swr";
import { AlertTriangle } from "lucide-react";
import { Badge, Card, CardContent, CardHeader, CardTitle, Skeleton } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { errorMessage, getData } from "@/lib/api";
import { formatMoney } from "@/lib/utils";
import type { AdminStats } from "@/types";

function Stat({ label, value, sub, href }: { label: string; value: string; sub?: string; href?: string }) {
  const body = (
    <Card className="h-full transition hover:border-foreground/30">
      <CardContent>
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="mt-1 font-display text-3xl font-semibold tabular-nums">{value}</p>
        {sub && <p className="mt-1 text-xs text-muted-foreground">{sub}</p>}
      </CardContent>
    </Card>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}

export default function AdminDashboard() {
  const { data: s, error, isLoading, mutate } = useSWR<AdminStats>("/admin/stats", getData, {
    refreshInterval: 60_000,
  });

  if (!s && error && !isLoading) {
    return (
      <Card>
        <CardContent className="flex flex-col items-start gap-3">
          <p className="font-semibold">Couldn&apos;t load the dashboard</p>
          <p className="text-sm text-muted-foreground">{errorMessage(error)}</p>
          <Button variant="outline" onClick={() => mutate()}>
            Try again
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!s) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-28" />
        ))}
      </div>
    );
  }

  return (
    <div className="grid gap-6">
      <h1 className="text-3xl font-semibold">Dashboard</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Sales today" value={formatMoney(s.today.revenue)} sub={`${s.today.orders} orders`} />
        <Stat label="Sales this month" value={formatMoney(s.month.revenue)} sub={`${s.month.orders} orders`} />
        <Stat
          label="Pending orders"
          value={String(s.pendingOrders)}
          sub="Waiting for confirmation"
          href="/admin/orders?status=pending"
        />
        <Stat
          label="Customers"
          value={String(s.customers)}
          sub={`${s.activeProducts} products live`}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Top products · last 30 days</CardTitle>
          </CardHeader>
          <CardContent>
            {s.topProducts.length === 0 ? (
              <p className="text-sm text-muted-foreground">No sales yet.</p>
            ) : (
              <ol className="grid gap-3">
                {s.topProducts.map((p, i) => (
                  <li key={`${p.productId}-${i}`} className="flex items-center gap-3 text-sm">
                    <span className="grid size-7 place-items-center rounded-full bg-accent text-xs font-bold">
                      {i + 1}
                    </span>
                    <span className="flex-1 truncate font-semibold">{p.productName}</span>
                    <span className="text-muted-foreground">{p.quantity} sold</span>
                    <span className="w-24 text-right font-semibold">{formatMoney(p.revenue)}</span>
                  </li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="size-5 text-warning" /> Low stock (≤ {s.lowStockThreshold})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {s.lowStock.length === 0 ? (
              <p className="text-sm text-muted-foreground">Everything is well stocked.</p>
            ) : (
              <ul className="grid gap-2">
                {s.lowStock.map((v) => (
                  <li key={v.variantId}>
                    <Link
                      href={`/admin/products/${v.productId}`}
                      className="flex items-center gap-3 rounded-md p-1.5 text-sm hover:bg-accent"
                    >
                      <span className="flex-1 truncate">
                        <span className="font-semibold">{v.productName}</span>
                        {v.variantName !== "Default" && <span className="text-muted-foreground"> · {v.variantName}</span>}
                      </span>
                      <Badge tone={v.stock === 0 ? "danger" : "warning"}>
                        {v.stock === 0 ? "Out of stock" : `${v.stock} left`}
                      </Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
