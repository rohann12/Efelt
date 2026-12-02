"use client";

import Link from "next/link";
import { useState } from "react";
import useSWR from "swr";
import { toast } from "sonner";
import { Plus, Search, Star } from "lucide-react";
import { ProductImage } from "@/components/ProductCard";
import { Button } from "@/components/ui/button";
import { Badge, Card, Skeleton } from "@/components/ui/card";
import { Input } from "@/components/ui/form-controls";
import { useDebounce } from "@/hooks/useDebounce";
import { errorMessage, getData, patchData } from "@/lib/api";
import { cn, formatMoney } from "@/lib/utils";
import type { Paginated, ProductListItem } from "@/types";

export default function AdminProductsPage() {
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const debounced = useDebounce(q, 300);
  const key = `/admin/products?page=${page}&limit=20${debounced ? `&q=${encodeURIComponent(debounced)}` : ""}`;
  const { data, mutate } = useSWR<Paginated<ProductListItem>>(key, getData, { keepPreviousData: true });

  async function toggle(p: ProductListItem, field: "isActive" | "isFeatured") {
    try {
      await patchData(`/admin/products/${p.id}`, { [field]: !p[field] });
      await mutate();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold">Products</h1>
        <Button asChild>
          <Link href="/admin/products/new">
            <Plus /> Add product
          </Link>
        </Button>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search products"
          className="pl-9"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
        />
      </div>

      <Card className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="border-b text-left text-xs text-muted-foreground uppercase">
            <tr>
              <th className="p-3">Product</th>
              <th className="p-3">Category</th>
              <th className="p-3">Price</th>
              <th className="p-3">Stock</th>
              <th className="p-3">Visible</th>
              <th className="p-3">Featured</th>
            </tr>
          </thead>
          <tbody>
            {!data
              ? Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={6} className="p-3">
                      <Skeleton className="h-10" />
                    </td>
                  </tr>
                ))
              : data.items.map((p) => (
                  <tr key={p.id} className="border-b last:border-0 hover:bg-muted/50">
                    <td className="p-3">
                      <Link href={`/admin/products/${p.id}`} className="flex items-center gap-3">
                        <span className="size-10 shrink-0 overflow-hidden rounded-md bg-muted">
                          <ProductImage src={p.image} alt="" />
                        </span>
                        <span className="font-semibold hover:text-primary">{p.name}</span>
                      </Link>
                    </td>
                    <td className="p-3 text-muted-foreground">{p.category?.name ?? "—"}</td>
                    <td className="p-3 whitespace-nowrap">
                      {formatMoney(p.minPrice)}
                      {p.maxPrice !== p.minPrice && ` – ${formatMoney(p.maxPrice)}`}
                    </td>
                    <td className="p-3">
                      <Badge tone={p.totalStock === 0 ? "danger" : p.totalStock <= 5 ? "warning" : "neutral"}>
                        {p.totalStock}
                        {p.variantCount > 1 && ` · ${p.variantCount} options`}
                      </Badge>
                    </td>
                    <td className="p-3">
                      <button
                        onClick={() => toggle(p, "isActive")}
                        className={cn(
                          "relative h-6 w-11 rounded-full transition",
                          p.isActive ? "bg-success" : "bg-input",
                        )}
                        aria-label={p.isActive ? "Hide product" : "Show product"}
                      >
                        <span
                          className={cn(
                            "absolute top-0.5 size-5 rounded-full bg-white shadow transition-all",
                            p.isActive ? "left-[22px]" : "left-0.5",
                          )}
                        />
                      </button>
                    </td>
                    <td className="p-3">
                      <button onClick={() => toggle(p, "isFeatured")} aria-label="Toggle featured">
                        <Star
                          className={cn("size-5", p.isFeatured ? "fill-warning text-warning" : "text-muted-foreground")}
                        />
                      </button>
                    </td>
                  </tr>
                ))}
            {data?.items.length === 0 && (
              <tr>
                <td colSpan={6} className="p-10 text-center text-muted-foreground">
                  No products found.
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
