"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import useSWR, { mutate } from "swr";
import { toast } from "sonner";
import { Banknote, Plus } from "lucide-react";
import { AddressForm, AddressText } from "@/components/AddressForm";
import { CartSummary } from "@/components/CartSummary";
import { ProductImage } from "@/components/ProductCard";
import { Button } from "@/components/ui/button";
import { Badge, Card, CardContent, CardHeader, CardTitle, Skeleton } from "@/components/ui/card";
import { Field, Textarea } from "@/components/ui/form-controls";
import { SERVER_CART_KEY, useCart } from "@/hooks/useCart";
import { useRequireAuth } from "@/hooks/useAuth";
import { errorMessage, getData, postData } from "@/lib/api";
import { cn, formatMoney } from "@/lib/utils";
import type { Address, Order } from "@/types";

export default function CheckoutPage() {
  const router = useRouter();
  const { ready, user } = useRequireAuth();
  const { cart, isLoading: cartLoading } = useCart();
  const { data: addresses, mutate: mutateAddresses } = useSWR<Address[]>(ready ? "/addresses" : null, getData);
  const [chosenId, setAddressId] = useState<string | null>(null);
  const [addingNew, setAdding] = useState(false);
  const [note, setNote] = useState("");
  const [placing, setPlacing] = useState(false);

  // The picked address if it still exists, else the default, else the first.
  const addressId =
    (chosenId && addresses?.some((a) => a.id === chosenId) ? chosenId : null) ??
    addresses?.find((a) => a.isDefault)?.id ??
    addresses?.[0]?.id ??
    null;
  const adding = addingNew || addresses?.length === 0;

  if (!ready || cartLoading || !addresses) {
    return (
      <div className="container-page grid gap-4 py-10">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-48" />
      </div>
    );
  }

  if (cart.lines.length === 0 && !placing) {
    return (
      <div className="container-page py-20 text-center">
        <h1 className="text-3xl font-semibold">Your cart is empty</h1>
        <Button asChild className="mt-6">
          <Link href="/shop">Continue shopping</Link>
        </Button>
      </div>
    );
  }

  async function placeOrder() {
    if (!addressId) {
      toast.error("Choose a delivery address");
      return;
    }
    setPlacing(true);
    try {
      const order = await postData<Order>("/orders", { addressId, note: note.trim() || null });
      await mutate(SERVER_CART_KEY);
      router.replace(`/orders/${order.id}?placed=1`);
    } catch (err) {
      toast.error(errorMessage(err));
      await mutate(SERVER_CART_KEY);
      setPlacing(false);
    }
  }

  return (
    <div className="container-page py-8 sm:py-10">
      <h1 className="mb-6 text-3xl font-semibold sm:text-4xl">Checkout</h1>
      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="grid gap-6">
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>1. Delivery address</CardTitle>
              {!adding && (
                <Button variant="outline" size="sm" onClick={() => setAdding(true)}>
                  <Plus /> New address
                </Button>
              )}
            </CardHeader>
            <CardContent className="grid gap-3">
              {addresses.map((a) => (
                <label
                  key={a.id}
                  className={cn(
                    "flex cursor-pointer gap-3 rounded-lg border p-4 transition",
                    addressId === a.id ? "border-primary bg-primary/5" : "hover:border-foreground/30",
                  )}
                >
                  <input
                    type="radio"
                    name="address"
                    className="mt-1 accent-[var(--primary)]"
                    checked={addressId === a.id}
                    onChange={() => setAddressId(a.id)}
                  />
                  <div className="flex-1">
                    <AddressText address={a} />
                  </div>
                  {a.isDefault && <Badge>Default</Badge>}
                </label>
              ))}
              {adding && (
                <div className="rounded-lg border border-dashed p-4">
                  <AddressForm
                    defaultName={user?.name ?? ""}
                    defaultPhone={user?.phone ?? ""}
                    onSaved={async (a) => {
                      await mutateAddresses();
                      setAddressId(a.id);
                      setAdding(false);
                    }}
                    onCancel={addresses.length ? () => setAdding(false) : undefined}
                  />
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>2. Payment</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-3 rounded-lg border border-primary bg-primary/5 p-4">
                <Banknote className="size-6 text-primary" />
                <div>
                  <p className="font-semibold">Cash on delivery</p>
                  <p className="text-sm text-muted-foreground">Pay {formatMoney(cart.total)} when your parcel arrives.</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>3. Review items</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3">
              {cart.lines.map((l) => (
                <div key={l.variantId} className="flex items-center gap-3">
                  <div className="size-14 shrink-0 overflow-hidden rounded-md bg-muted">
                    <ProductImage src={l.image} alt={l.productName} />
                  </div>
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="truncate font-semibold">{l.productName}</p>
                    <p className="text-muted-foreground">
                      {l.variantName !== "Default" && `${l.variantName} · `}Qty {l.quantity}
                    </p>
                    {l.issue && <p className="text-xs font-semibold text-destructive">{l.issue}</p>}
                  </div>
                  <p className="text-sm font-semibold">{formatMoney(l.lineTotal)}</p>
                </div>
              ))}
              <Field label="Note for the seller (optional)" htmlFor="note" className="mt-2">
                <Textarea
                  id="note"
                  maxLength={500}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Gift message, delivery instructions…"
                />
              </Field>
            </CardContent>
          </Card>
        </div>

        <div className="lg:sticky lg:top-24 lg:self-start">
          <CartSummary cart={cart}>
            {cart.hasIssues && (
              <p className="text-xs text-destructive">
                Some items changed. <Link href="/cart" className="underline">Review your cart</Link>.
              </p>
            )}
            <Button size="lg" onClick={placeOrder} loading={placing} disabled={!addressId || cart.hasIssues}>
              Place order · {formatMoney(cart.total)}
            </Button>
          </CartSummary>
        </div>
      </div>
    </div>
  );
}
