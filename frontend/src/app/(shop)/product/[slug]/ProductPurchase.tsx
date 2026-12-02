"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Check, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/card";
import { Price } from "@/components/Price";
import { ProductImage } from "@/components/ProductCard";
import { QuantityInput } from "@/components/QuantityInput";
import { useCart } from "@/hooks/useCart";
import { cn } from "@/lib/utils";
import type { ProductDetail } from "@/types";

export function ProductPurchase({ product }: { product: ProductDetail }) {
  const router = useRouter();
  const { add, cart } = useCart();
  const firstAvailable = product.variants.find((v) => v.stock > 0) ?? product.variants[0];
  const [variantId, setVariantId] = useState(firstAvailable?.id);
  const [quantity, setQuantity] = useState(1);
  const [imageIndex, setImageIndex] = useState(0);
  const [adding, setAdding] = useState(false);

  const variant = product.variants.find((v) => v.id === variantId) ?? firstAvailable;
  const inCart = cart.lines.find((l) => l.variantId === variant?.id)?.quantity ?? 0;
  const maxQty = Math.max(0, Math.min(99, (variant?.stock ?? 0) - inCart));
  const showVariants = product.variants.length > 1 || product.variants[0]?.name !== "Default";

  async function onAdd() {
    if (!variant) return;
    setAdding(true);
    const ok = await add(variant.id, quantity, variant.stock);
    setAdding(false);
    if (ok) {
      toast.success("Added to cart", {
        description: `${product.name}${showVariants ? ` · ${variant.name}` : ""} × ${quantity}`,
        action: { label: "View cart", onClick: () => router.push("/cart") },
      });
      setQuantity(1);
    }
  }

  return (
    <div className="grid gap-8 md:grid-cols-2 md:gap-12">
      <div className="grid gap-3">
        <div className="aspect-square overflow-hidden rounded-2xl border bg-muted">
          <ProductImage src={product.images[imageIndex] ?? null} alt={product.name} />
        </div>
        {product.images.length > 1 && (
          <div className="flex gap-2 overflow-x-auto pb-1">
            {product.images.map((src, i) => (
              <button
                key={src + i}
                onClick={() => setImageIndex(i)}
                className={cn(
                  "size-16 shrink-0 overflow-hidden rounded-lg border-2 sm:size-20",
                  i === imageIndex ? "border-primary" : "border-transparent opacity-70 hover:opacity-100",
                )}
                aria-label={`Show image ${i + 1}`}
              >
                <img src={src} alt="" className="size-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-col gap-5">
        <div>
          {product.category && (
            <Link
              href={`/shop?category=${product.category.slug}`}
              className="text-xs font-semibold tracking-widest text-muted-foreground uppercase hover:text-primary"
            >
              {product.category.name}
            </Link>
          )}
          <h1 className="mt-1 text-3xl font-semibold sm:text-4xl">{product.name}</h1>
          {variant && <Price className="mt-3 text-2xl" amount={variant.price} compareAt={variant.compareAtPrice} />}
        </div>

        {showVariants && (
          <div>
            <p className="mb-2 text-sm font-semibold">
              Option: <span className="font-normal text-muted-foreground">{variant?.name}</span>
            </p>
            <div className="flex flex-wrap gap-2">
              {product.variants.map((v) => (
                <button
                  key={v.id}
                  onClick={() => {
                    setVariantId(v.id);
                    setQuantity(1);
                  }}
                  className={cn(
                    "rounded-full border px-4 py-2 text-sm font-semibold transition",
                    v.id === variant?.id ? "border-primary bg-primary/10 text-primary" : "bg-card hover:border-foreground/40",
                    v.stock <= 0 && "text-muted-foreground line-through",
                  )}
                >
                  {v.name}
                </button>
              ))}
            </div>
          </div>
        )}

        <div>
          {variant && variant.stock <= 0 ? (
            <Badge tone="danger">Out of stock</Badge>
          ) : variant && variant.stock <= 5 ? (
            <Badge tone="warning">Only {variant.stock} left</Badge>
          ) : (
            <Badge tone="success">
              <Check className="size-3" /> In stock
            </Badge>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <QuantityInput value={quantity} min={1} max={Math.max(1, maxQty)} onChange={setQuantity} />
          <Button size="lg" className="flex-1" onClick={onAdd} loading={adding} disabled={!variant || maxQty <= 0}>
            <ShoppingBag />
            {variant && variant.stock <= 0 ? "Sold out" : maxQty <= 0 ? "All stock is in your cart" : "Add to cart"}
          </Button>
        </div>

        {product.description && (
          <div className="border-t pt-5">
            <h2 className="mb-2 font-sans text-sm font-bold tracking-wide uppercase">Details</h2>
            <p className="leading-relaxed whitespace-pre-line text-muted-foreground">{product.description}</p>
          </div>
        )}
      </div>
    </div>
  );
}
