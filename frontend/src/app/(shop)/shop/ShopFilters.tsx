"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input } from "@/components/ui/form-controls";
import { Select, type SelectOption } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { Category } from "@/types";

export interface ShopParams {
  q: string;
  category: string;
  /** In major units, as typed. */
  min: string;
  max: string;
  inStock: boolean;
  sort: string;
  page: number;
}

function flatten(cats: Category[], depth = 0): SelectOption[] {
  return cats.flatMap((c) => [{ value: c.slug, label: c.name, depth }, ...flatten(c.children, depth + 1)]);
}

const SORT_OPTIONS: SelectOption[] = [
  { value: "newest", label: "Newest" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "name", label: "Name" },
];

export function ShopFilters({ params, categories }: { params: ShopParams; categories: Category[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(params);

  function apply(next: ShopParams) {
    const qs = new URLSearchParams();
    if (next.q) qs.set("q", next.q);
    if (next.category) qs.set("category", next.category);
    if (next.min) qs.set("min", next.min);
    if (next.max) qs.set("max", next.max);
    if (next.inStock) qs.set("inStock", "true");
    if (next.sort && next.sort !== "newest") qs.set("sort", next.sort);
    router.push(`/shop${qs.size ? `?${qs}` : ""}`);
    setOpen(false);
  }

  const update = (patch: Partial<ShopParams>, immediate = false) => {
    const next = { ...draft, ...patch, page: 1 };
    setDraft(next);
    if (immediate) apply(next);
  };

  return (
    <aside>
      <Button variant="outline" className="w-full lg:hidden" onClick={() => setOpen((o) => !o)}>
        <SlidersHorizontal /> Filters & sort
      </Button>
      <form
        className={cn("mt-4 grid gap-5 lg:sticky lg:top-24 lg:mt-0", !open && "hidden lg:grid")}
        onSubmit={(e) => {
          e.preventDefault();
          apply(draft);
        }}
      >
        <Field label="Search" htmlFor="f-q">
          <Input id="f-q" value={draft.q} onChange={(e) => update({ q: e.target.value })} placeholder="Bunny, garland…" />
        </Field>
        <Field label="Category" htmlFor="f-cat">
          <Select
            id="f-cat"
            value={draft.category}
            onChange={(category) => update({ category }, true)}
            options={[{ value: "", label: "All categories" }, ...flatten(categories)]}
          />
        </Field>
        <Field label="Sort by" htmlFor="f-sort">
          <Select
            id="f-sort"
            value={draft.sort}
            onChange={(sort) => update({ sort }, true)}
            options={SORT_OPTIONS}
          />
        </Field>
        <Field label="Price">
          <div className="flex items-center gap-2">
            <Input
              inputMode="decimal"
              placeholder="Min"
              value={draft.min}
              onChange={(e) => update({ min: e.target.value.replace(/[^\d.]/g, "") })}
            />
            <span className="text-muted-foreground">–</span>
            <Input
              inputMode="decimal"
              placeholder="Max"
              value={draft.max}
              onChange={(e) => update({ max: e.target.value.replace(/[^\d.]/g, "") })}
            />
          </div>
        </Field>
        <Checkbox
          label="In stock only"
          checked={draft.inStock}
          onChange={(e) => update({ inStock: e.target.checked }, true)}
        />
        <div className="flex gap-2">
          <Button type="submit" className="flex-1">
            Apply
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              const cleared = { q: "", category: "", min: "", max: "", inStock: false, sort: "newest", page: 1 };
              setDraft(cleared);
              apply(cleared);
            }}
          >
            Reset
          </Button>
        </div>
      </form>
    </aside>
  );
}
