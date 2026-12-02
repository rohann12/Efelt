"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import useSWR from "swr";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { ProductForm } from "@/components/admin/ProductForm";
import { Skeleton } from "@/components/ui/card";
import { getData } from "@/lib/api";
import type { ProductDetail } from "@/types";

export default function EditProductPage() {
  const { id } = useParams<{ id: string }>();
  const { data: product, error } = useSWR<ProductDetail>(`/admin/products/${id}`, getData, {
    revalidateOnFocus: false,
  });

  return (
    <div className="grid gap-5">
      <Link href="/admin/products" className="flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Products
      </Link>
      {error ? (
        <p className="text-muted-foreground">Product not found.</p>
      ) : !product ? (
        <Skeleton className="h-96" />
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-3xl font-semibold">{product.name}</h1>
            {product.isActive && (
              <Link
                href={`/product/${product.slug}`}
                target="_blank"
                className="flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
              >
                View in store <ExternalLink className="size-3.5" />
              </Link>
            )}
          </div>
          <ProductForm key={product.id} product={product} />
        </>
      )}
    </div>
  );
}
