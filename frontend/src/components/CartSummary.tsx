import { formatMoney } from "@/lib/utils";
import type { Cart } from "@/types";

export function CartSummary({ cart, children }: { cart: Cart; children?: React.ReactNode }) {
  const toFree = cart.freeShippingThreshold - cart.subtotal;
  return (
    <div className="grid gap-3 rounded-xl border bg-card p-5">
      <h2 className="text-lg font-semibold">Order summary</h2>
      <dl className="grid gap-2 text-sm">
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Subtotal</dt>
          <dd>{formatMoney(cart.subtotal)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Shipping</dt>
          <dd>{cart.shippingFee === 0 ? "Free" : formatMoney(cart.shippingFee)}</dd>
        </div>
        <div className="mt-1 flex justify-between border-t pt-3 text-base font-bold">
          <dt>Total</dt>
          <dd>{formatMoney(cart.total)}</dd>
        </div>
      </dl>
      {cart.shippingFee > 0 && toFree > 0 && (
        <p className="rounded-md bg-secondary px-3 py-2 text-xs text-secondary-foreground">
          Add {formatMoney(toFree)} more for free shipping.
        </p>
      )}
      {children}
    </div>
  );
}
