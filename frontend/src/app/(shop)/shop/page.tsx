import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ShopFilters, type ShopParams } from "./ShopFilters";
import { ProductGrid } from "@/components/ProductCard";
import { Button } from "@/components/ui/button";
import { serverGet } from "@/lib/server-api";
import type { Category, ProductPage } from "@/types";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function pick(params: Awaited<SearchParams>): ShopParams {
  const one = (k: string) => {
    const v = params[k];
    return (Array.isArray(v) ? v[0] : v) ?? "";
  };
  return {
    q: one("q"),
    category: one("category"),
    min: one("min"),
    max: one("max"),
    inStock: one("inStock") === "true",
    sort: one("sort") || "newest",
    page: Math.max(1, Number.parseInt(one("page"), 10) || 1),
  };
}

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const p = pick(await searchParams);
  if (p.q) return { title: `Search: ${p.q}` };
  if (p.category) {
    const data = await serverGet<ProductPage>(`/products?category=${encodeURIComponent(p.category)}&limit=1`);
    if (data?.category) {
      return { title: data.category.name, description: data.category.description ?? undefined };
    }
  }
  return { title: "Shop" };
}

export default async function ShopPage({ searchParams }: { searchParams: SearchParams }) {
  const params = pick(await searchParams);

  const qs = new URLSearchParams();
  if (params.q) qs.set("q", params.q);
  if (params.category) qs.set("category", params.category);
  if (params.min) qs.set("minPrice", String(Math.round(Number(params.min) * 100)));
  if (params.max) qs.set("maxPrice", String(Math.round(Number(params.max) * 100)));
  if (params.inStock) qs.set("inStock", "true");
  qs.set("sort", params.sort);
  qs.set("page", String(params.page));
  qs.set("limit", "12");

  const [data, categories] = await Promise.all([
    serverGet<ProductPage>(`/products?${qs}`),
    serverGet<Category[]>("/categories"),
  ]);
  if (!data && params.category) notFound();

  const title = params.q ? `Results for “${params.q}”` : (data?.category?.name ?? "Shop all");

  const pageHref = (page: number) => {
    const next = new URLSearchParams();
    Object.entries({ ...params, page: String(page) }).forEach(([k, v]) => {
      if (v && v !== "false") next.set(k, String(v));
    });
    return `/shop?${next}`;
  };

  return (
    <div className="container-page py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-semibold sm:text-4xl">{title}</h1>
        {data?.category?.description && <p className="mt-2 text-muted-foreground">{data.category.description}</p>}
        {data && (
          <p className="mt-1 text-sm text-muted-foreground">
            {data.total} product{data.total === 1 ? "" : "s"}
          </p>
        )}
      </div>

      <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
        {/* key: reset the form when the URL changes (e.g. header search) */}
        <ShopFilters key={JSON.stringify(params)} params={params} categories={categories ?? []} />

        <div>
          {!data ? (
            <div className="rounded-xl border border-dashed p-10 text-center text-muted-foreground">
              We couldn&apos;t load products right now. Please try again shortly.
            </div>
          ) : data.items.length === 0 ? (
            <div className="rounded-xl border border-dashed p-10 text-center">
              <p className="font-semibold">Nothing matches those filters.</p>
              <Button asChild variant="link">
                <Link href="/shop">Clear filters</Link>
              </Button>
            </div>
          ) : (
            <>
              <ProductGrid products={data.items} />
              {data.totalPages > 1 && (
                <nav className="mt-10 flex items-center justify-center gap-3" aria-label="Pagination">
                  {data.page > 1 ? (
                    <Button asChild variant="outline">
                      <Link href={pageHref(data.page - 1)}>Previous</Link>
                    </Button>
                  ) : (
                    <Button variant="outline" disabled>
                      Previous
                    </Button>
                  )}
                  <span className="text-sm text-muted-foreground">
                    Page {data.page} of {data.totalPages}
                  </span>
                  {data.page < data.totalPages ? (
                    <Button asChild variant="outline">
                      <Link href={pageHref(data.page + 1)}>Next</Link>
                    </Button>
                  ) : (
                    <Button variant="outline" disabled>
                      Next
                    </Button>
                  )}
                </nav>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
