import { cn, formatMoney } from "@/lib/utils";

export function Price({
  amount,
  compareAt,
  from,
  className,
}: {
  amount: number;
  compareAt?: number | null;
  /** Prefix with "From" when variants have different prices. */
  from?: boolean;
  className?: string;
}) {
  const onSale = compareAt !== null && compareAt !== undefined && compareAt > amount;
  return (
    <span className={cn("inline-flex flex-wrap items-baseline gap-x-2", className)}>
      <span className={cn("text-[1.0625rem] font-bold tabular-nums", onSale && "text-primary")}>
        {from && <span className="mr-1 text-xs font-normal text-muted-foreground">From</span>}
        {formatMoney(amount)}
      </span>
      {onSale && <s className="text-sm tabular-nums text-muted-foreground">{formatMoney(compareAt)}</s>}
    </span>
  );
}
