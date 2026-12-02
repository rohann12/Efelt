import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { ShopToolbar } from "./ShopFilters";
import { shopHref, type ShopParams } from "./shopParams";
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

  const pageHref = (page: number) => shopHref({ ...params, page });

  return (
    <div className="container-page pt-8 pb-4 sm:pt-12">
      <header className="mb-8 max-w-2xl">
        <p className="mb-2 text-sm font-semibold tracking-[0.18em] text-primary uppercase">
          {params.q ? "Search" : data?.category ? "Collection" : "The shop"}
        </p>
        <h1 className="text-4xl leading-[1.05] font-semibold sm:text-5xl">{title}</h1>
        {data?.category?.description && (
          <p className="mt-3 text-lg text-muted-foreground">{data.category.description}</p>
        )}
      </header>

      <div className="sticky top-16 z-30 -mx-4 mb-6 bg-background/85 px-4 py-3 backdrop-blur-md sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <ShopToolbar params={params} categories={categories ?? []} />
      </div>

      {data && data.items.length > 0 && (
        <p className="mb-4 text-sm font-medium text-muted-foreground">
          {data.total} {data.total === 1 ? "piece" : "pieces"}
        </p>
      )}

      {!data ? (
        <EmptyState title="We couldn’t load products right now." text="Please try again in a moment." />
      ) : data.items.length === 0 ? (
        <EmptyState title="Nothing matches those filters." text="Try a different search or clear the filters.">
          <Button asChild variant="outline" className="mt-5">
            <Link href="/shop">Clear filters</Link>
          </Button>
        </EmptyState>
      ) : (
        <>
          <ProductGrid products={data.items} />
          {data.totalPages > 1 && (
            <nav className="mt-14 flex items-center justify-center gap-2" aria-label="Pagination">
              <PageLink href={data.page > 1 ? pageHref(data.page - 1) : null} label="Previous page">
                <ArrowLeft />
              </PageLink>
              {Array.from({ length: data.totalPages }, (_, i) => i + 1).map((n) => (
                <Link
                  key={n}
                  href={pageHref(n)}
                  aria-current={n === data.page ? "page" : undefined}
                  className={
                    n === data.page
                      ? "grid size-11 place-items-center rounded-full bg-foreground font-semibold text-background"
                      : "grid size-11 place-items-center rounded-full font-semibold text-foreground/70 transition hover:bg-card hover:text-foreground"
                  }
                >
                  {n}
                </Link>
              ))}
              <PageLink href={data.page < data.totalPages ? pageHref(data.page + 1) : null} label="Next page">
                <ArrowRight />
              </PageLink>
            </nav>
          )}
        </>
      )}
    </div>
  );
}

function PageLink({ href, label, children }: { href: string | null; label: string; children: React.ReactNode }) {
  const cls = "grid size-11 place-items-center rounded-full border border-foreground/15 bg-card/80 [&_svg]:size-4";
  return href ? (
    <Link href={href} aria-label={label} className={`${cls} transition hover:border-foreground/30 hover:bg-card`}>
      {children}
    </Link>
  ) : (
    <span aria-hidden className={`${cls} opacity-40`}>
      {children}
    </span>
  );
}

function EmptyState({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) {
  return (
    <div className="relative overflow-hidden rounded-[2rem] bg-card/70 px-6 py-16 text-center">
      <div aria-hidden className="blob felt absolute -top-10 -left-10 size-40 bg-secondary/70" />
      <div aria-hidden className="blob felt absolute -right-8 -bottom-12 size-36 bg-accent" />
      <div className="relative">
        <p className="font-display text-2xl font-semibold">{title}</p>
        <p className="mt-2 text-muted-foreground">{text}</p>
        {children}
      </div>
    </div>
  );
}
