"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, ShoppingBag, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/card";
import { CartSummary } from "@/components/CartSummary";
import { ProductImage } from "@/components/ProductCard";
import { QuantityInput } from "@/components/QuantityInput";
import { useCart } from "@/hooks/useCart";
import { formatMoney } from "@/lib/utils";
import { useAuthStore } from "@/stores/authStore";

export default function CartPage() {
  const { cart, isLoading, setQuantity, remove } = useCart();
  const token = useAuthStore((s) => s.token);
  const router = useRouter();

  if (isLoading) {
    return (
      <div className="container-page grid gap-4 py-10">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
      </div>
    );
  }

  if (cart.lines.length === 0) {
    return (
      <div className="container-page flex flex-col items-center py-20 text-center">
        <span className="grid size-16 place-items-center rounded-full bg-accent">
          <ShoppingBag className="size-7 text-primary" />
        </span>
        <h1 className="mt-5 text-3xl font-semibold">Your cart is empty</h1>
        <p className="mt-2 text-muted-foreground">Find something soft and lovely to fill it.</p>
        <Button asChild size="lg" className="mt-6">
          <Link href="/shop">Start shopping</Link>
        </Button>
      </div>
    );
  }

  const checkoutHref = token ? "/checkout" : "/login?redirect=/checkout";

  return (
    <div className="container-page py-8 sm:py-10">
      <h1 className="mb-6 text-3xl font-semibold sm:text-4xl">Your cart</h1>
      <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
        <ul className="grid gap-3">
          {cart.lines.map((line) => (
            <li key={line.variantId} className="flex gap-4 rounded-xl border bg-card p-3 sm:p-4">
              <Link
                href={`/product/${line.productSlug}`}
                className="size-20 shrink-0 overflow-hidden rounded-lg bg-muted sm:size-24"
              >
                <ProductImage src={line.image} alt={line.productName} />
              </Link>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <Link href={`/product/${line.productSlug}`} className="font-semibold hover:text-primary">
                      {line.productName}
                    </Link>
                    {line.variantName !== "Default" && (
                      <p className="text-sm text-muted-foreground">{line.variantName}</p>
                    )}
                  </div>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Remove ${line.productName}`}
                    onClick={() => remove(line.variantId)}
                  >
                    <Trash2 />
                  </Button>
                </div>
                {line.issue && (
                  <p className="flex items-center gap-1 text-xs font-semibold text-destructive">
                    <AlertTriangle className="size-3.5" /> {line.issue}
                  </p>
                )}
                <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-1">
                  <QuantityInput
                    value={line.quantity}
                    min={1}
                    max={Math.max(1, Math.min(99, line.stock))}
                    onChange={(q) => setQuantity(line.variantId, q)}
                    disabled={line.stock <= 0}
                  />
                  <div className="text-right">
                    <p className="font-semibold">{formatMoney(line.lineTotal)}</p>
                    {line.quantity > 1 && (
                      <p className="text-xs text-muted-foreground">{formatMoney(line.unitPrice)} each</p>
                    )}
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>

        <div className="lg:sticky lg:top-24 lg:self-start">
          <CartSummary cart={cart}>
            {cart.hasIssues && (
              <p className="text-xs text-destructive">Fix the highlighted items before checking out.</p>
            )}
            <Button size="lg" disabled={cart.hasIssues} onClick={() => router.push(checkoutHref)}>
              {token ? "Checkout" : "Log in to checkout"}
            </Button>
            {!token && (
              <p className="text-center text-xs text-muted-foreground">
                We&apos;ll send a one-time code to your phone. No password needed.
              </p>
            )}
          </CartSummary>
        </div>
      </div>
    </div>
  );
}
