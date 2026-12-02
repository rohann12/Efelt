import { ProductImage } from "@/components/ProductCard";
import { formatMoney } from "@/lib/utils";
import type { Order } from "@/types";

export function OrderItems({ order }: { order: Order }) {
  return (
    <div className="grid gap-3">
      {order.items.map((item) => (
        <div key={item.id} className="flex items-center gap-3">
          <div className="size-14 shrink-0 overflow-hidden rounded-md bg-muted">
            <ProductImage src={item.imageUrl} alt={item.productName} />
          </div>
          <div className="min-w-0 flex-1 text-sm">
            <p className="truncate font-semibold">{item.productName}</p>
            <p className="text-muted-foreground">
              {item.variantName !== "Default" && `${item.variantName} · `}
              {item.quantity} × {formatMoney(item.unitPrice)}
            </p>
          </div>
          <p className="text-sm font-semibold">{formatMoney(item.lineTotal)}</p>
        </div>
      ))}
      <dl className="mt-2 grid gap-1.5 border-t pt-3 text-sm">
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Subtotal</dt>
          <dd>{formatMoney(order.subtotal)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Shipping</dt>
          <dd>{order.shippingFee === 0 ? "Free" : formatMoney(order.shippingFee)}</dd>
        </div>
        <div className="flex justify-between text-base font-bold">
          <dt>Total</dt>
          <dd>{formatMoney(order.total)}</dd>
        </div>
      </dl>
    </div>
  );
}
