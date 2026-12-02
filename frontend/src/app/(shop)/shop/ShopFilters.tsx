"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Loader2, Search, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form-controls";
import { Select, type SelectOption } from "@/components/ui/select";
import { useDebounce } from "@/hooks/useDebounce";
import { CURRENCY_SYMBOL, cn, formatMoney } from "@/lib/utils";
import type { Category } from "@/types";
import { shopHref, type ShopParams } from "./shopParams";

const SORT_OPTIONS: SelectOption[] = [
  { value: "newest", label: "Newest" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "name", label: "Name A–Z" },
];

/** Quick price ranges, in major units. */
const PRICE_PRESETS = [
  { label: `Under ${formatMoney(50000)}`, min: "", max: "500" },
  { label: `${formatMoney(50000)} – ${formatMoney(150000)}`, min: "500", max: "1500" },
  { label: `${formatMoney(150000)}+`, min: "1500", max: "" },
];

function flatten(cats: Category[]): Category[] {
  return cats.flatMap((c) => [c, ...flatten(c.children)]);
}

function priceLabel(min: string, max: string) {
  const fmt = (v: string) => formatMoney(Math.round(Number(v) * 100));
  if (min && max) return `${fmt(min)} – ${fmt(max)}`;
  if (min) return `From ${fmt(min)}`;
  return `Up to ${fmt(max)}`;
}

export function ShopToolbar({ params, categories }: { params: ShopParams; categories: Category[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function go(patch: Partial<ShopParams>) {
    startTransition(() => router.push(shopHref({ ...params, ...patch, page: 1 }), { scroll: false }));
  }

  // Search: filters as you type (debounced). The URL may also change from the
  // header search, so follow it while the box isn't being edited.
  const [q, setQ] = useState(params.q);
  const [syncedQ, setSyncedQ] = useState(params.q);
  if (params.q !== syncedQ) {
    setSyncedQ(params.q);
    setQ(params.q);
  }
  const debouncedQ = useDebounce(q, 400);
  useEffect(() => {
    const next = debouncedQ.trim();
    if (next !== params.q) go({ q: next });
    // Only react to typing, not to every params change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedQ]);

  const all = flatten(categories);
  const activeCategory = all.find((c) => c.slug === params.category);
  const filterCount = (params.min || params.max ? 1 : 0) + (params.inStock ? 1 : 0);

  const chips: { label: string; clear: Partial<ShopParams> }[] = [];
  if (params.q) chips.push({ label: `“${params.q}”`, clear: { q: "" } });
  if (activeCategory) chips.push({ label: activeCategory.name, clear: { category: "" } });
  if (params.min || params.max) chips.push({ label: priceLabel(params.min, params.max), clear: { min: "", max: "" } });
  if (params.inStock) chips.push({ label: "In stock", clear: { inStock: false } });

  return (
    <div className="grid gap-4">
      {/* Categories */}
      <nav aria-label="Categories" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        <CategoryPill href={shopHref({ ...params, category: "" })} active={!params.category}>
          All
        </CategoryPill>
        {all.map((c) => (
          <CategoryPill
            key={c.id}
            href={shopHref({ ...params, category: c.slug, page: 1 })}
            active={c.slug === params.category}
            nested={Boolean(c.parentId)}
          >
            {c.name}
          </CategoryPill>
        ))}
      </nav>

      {/* Search, filters, sort */}
      <div className="flex flex-wrap items-center gap-2 sm:gap-3">
        <div className="relative min-w-0 flex-1 basis-full sm:basis-auto">
          <Search className="pointer-events-none absolute top-1/2 left-4 size-[1.125rem] -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            aria-label="Search products"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") go({ q: q.trim() });
            }}
            placeholder="Search bunnies, garlands, gifts…"
            className="h-12 rounded-full bg-card/90 pr-11 pl-11 [&::-webkit-search-cancel-button]:hidden"
          />
          {pending ? (
            <Loader2 className="absolute top-1/2 right-4 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />
          ) : q ? (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                setQ("");
                go({ q: "" });
              }}
              className="absolute top-1/2 right-2.5 grid size-7 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          ) : null}
        </div>

        <FiltersPopover params={params} count={filterCount} onApply={go} />

        <Select
          value={params.sort}
          onChange={(sort) => go({ sort })}
          options={SORT_OPTIONS}
          prefix="Sort:"
          align="end"
          className="w-auto flex-1 sm:flex-none"
          triggerClassName="h-12 rounded-full bg-card/90 pl-5 pr-4 sm:w-60"
        />
      </div>

      {chips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {chips.map((chip) => (
            <button
              key={chip.label}
              type="button"
              onClick={() => go(chip.clear)}
              className="group inline-flex items-center gap-1.5 rounded-full bg-foreground/[0.06] py-1.5 pr-2 pl-3.5 text-sm font-semibold transition hover:bg-foreground/10"
            >
              {chip.label}
              <span className="grid size-5 place-items-center rounded-full bg-foreground/10 transition group-hover:bg-foreground group-hover:text-background">
                <X className="size-3" />
              </span>
            </button>
          ))}
          <Link
            href="/shop"
            scroll={false}
            className="ml-1 text-sm font-semibold text-primary underline-offset-4 hover:underline"
          >
            Clear all
          </Link>
        </div>
      )}
    </div>
  );
}

function CategoryPill({
  href,
  active,
  nested,
  children,
}: {
  href: string;
  active: boolean;
  nested?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      scroll={false}
      aria-current={active ? "page" : undefined}
      className={cn(
        "shrink-0 rounded-full border px-4 py-2 text-[0.9375rem] font-semibold transition",
        active
          ? "felt border-foreground bg-foreground text-background shadow-[0_6px_16px_-10px_var(--foreground)]"
          : "border-foreground/12 bg-card/70 text-foreground/80 hover:border-foreground/30 hover:bg-card hover:text-foreground",
        nested && !active && "font-medium",
      )}
    >
      {children}
    </Link>
  );
}

function FiltersPopover({
  params,
  count,
  onApply,
}: {
  params: ShopParams;
  count: number;
  onApply: (patch: Partial<ShopParams>) => void;
}) {
  const [open, setOpen] = useState(false);
  const [min, setMin] = useState(params.min);
  const [max, setMax] = useState(params.max);
  const [inStock, setInStock] = useState(params.inStock);
  const ref = useRef<HTMLDivElement>(null);

  function toggle() {
    if (!open) {
      // Start from what's applied each time it opens.
      setMin(params.min);
      setMax(params.max);
      setInStock(params.inStock);
    }
    setOpen((o) => !o);
  }

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const digits = (v: string) => v.replace(/[^\d.]/g, "");

  return (
    <div ref={ref} className="relative flex-1 sm:flex-none">
      <Button
        type="button"
        variant="outline"
        aria-expanded={open}
        onClick={toggle}
        className={cn("h-12 w-full gap-2 px-5", count > 0 && "border-foreground/40")}
      >
        <SlidersHorizontal /> Filters
        {count > 0 && (
          <span className="grid size-5 place-items-center rounded-full bg-primary text-xs text-primary-foreground">
            {count}
          </span>
        )}
      </Button>

      {open && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onApply({ min, max, inStock });
            setOpen(false);
          }}
          className="animate-pop-in absolute top-full left-0 z-50 mt-2 grid w-[min(22rem,calc(100vw-2rem))] gap-5 rounded-3xl border border-border bg-popover p-5 shadow-[0_24px_48px_-20px_oklch(0.35_0.05_50/0.35)] sm:right-0 sm:left-auto"
        >
          <div className="grid gap-3">
            <p className="font-display text-lg font-semibold">Price</p>
            <div className="flex flex-wrap gap-2">
              {PRICE_PRESETS.map((p) => {
                const active = min === p.min && max === p.max;
                return (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      setMin(active ? "" : p.min);
                      setMax(active ? "" : p.max);
                    }}
                    className={cn(
                      "rounded-full border px-3 py-1.5 text-sm font-semibold transition",
                      active
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-foreground/12 hover:border-foreground/30",
                    )}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
            <div className="flex items-center gap-2">
              <label className="relative flex-1">
                <span className="sr-only">Minimum price</span>
                <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm text-muted-foreground">
                  {CURRENCY_SYMBOL}
                </span>
                <Input inputMode="decimal" placeholder="Min" value={min} onChange={(e) => setMin(digits(e.target.value))} className="pl-11" />
              </label>
              <span className="text-muted-foreground">–</span>
              <label className="relative flex-1">
                <span className="sr-only">Maximum price</span>
                <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm text-muted-foreground">
                  {CURRENCY_SYMBOL}
                </span>
                <Input inputMode="decimal" placeholder="Max" value={max} onChange={(e) => setMax(digits(e.target.value))} className="pl-11" />
              </label>
            </div>
          </div>

          <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl bg-muted/70 px-4 py-3">
            <span>
              <span className="block font-semibold">In stock only</span>
              <span className="text-sm text-muted-foreground">Hide sold-out items</span>
            </span>
            <input type="checkbox" className="peer sr-only" checked={inStock} onChange={(e) => setInStock(e.target.checked)} />
            <span
              aria-hidden
              className="relative h-7 w-12 shrink-0 rounded-full bg-foreground/20 transition peer-checked:bg-primary peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/30 after:absolute after:top-1 after:left-1 after:size-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-5"
            />
          </label>

          <div className="flex items-center justify-between gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setMin("");
                setMax("");
                setInStock(false);
              }}
            >
              Clear
            </Button>
            <Button type="submit" className="px-6">
              Show results
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
