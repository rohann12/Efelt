import Link from "next/link";
import { ArrowRight, ArrowUpRight, HandHeart, Leaf, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProductGrid } from "@/components/ProductCard";
import { serverGet } from "@/lib/server-api";
import { formatMoney } from "@/lib/utils";
import type { Category, ProductPage } from "@/types";

function SectionHeading({ eyebrow, title, href }: { eyebrow: string; title: string; href?: string }) {
  return (
    <div className="mb-7 flex items-end justify-between gap-4">
      <div>
        <p className="mb-1.5 text-sm font-semibold tracking-[0.18em] text-primary uppercase">{eyebrow}</p>
        <h2 className="text-3xl font-semibold sm:text-4xl">{title}</h2>
      </div>
      {href && (
        <Link
          href={href}
          className="group inline-flex shrink-0 items-center gap-1.5 rounded-full px-1 text-[0.9375rem] font-semibold text-foreground/80 hover:text-primary"
        >
          View all <ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  );
}

export default async function HomePage() {
  const [categories, featured, latest, config] = await Promise.all([
    serverGet<Category[]>("/categories"),
    serverGet<ProductPage>("/products?featured=true&limit=8"),
    serverGet<ProductPage>("/products?sort=newest&limit=8"),
    serverGet<{ freeShippingThreshold: number }>("/config"),
  ]);

  const tiles = (categories ?? []).flatMap((c) => (c.children.length ? c.children : [c])).slice(0, 6);

  return (
    <>
      <section className="container-page pt-6 sm:pt-10">
        <div className="felt stitch relative overflow-hidden rounded-[2.5rem] bg-primary px-7 py-16 text-primary-foreground sm:px-14 sm:py-24">
          <div aria-hidden className="blob felt absolute -top-20 -right-16 size-80 bg-[oklch(0.66_0.12_45)] sm:size-[26rem]" />
          <div aria-hidden className="blob felt absolute -bottom-24 right-40 hidden size-56 bg-[oklch(0.52_0.12_35)] md:block" />
          <div className="relative max-w-xl">
            <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-primary-foreground/15 px-3.5 py-1.5 text-sm font-semibold tracking-wide">
              <Leaf className="size-4" /> Handmade, small batch
            </p>
            <h1 className="text-5xl leading-[1.02] font-semibold sm:text-6xl">Soft little things, stitched by hand.</h1>
            <p className="mt-5 max-w-md text-lg opacity-90">
              Felt toys, cosy decor, ornaments and thoughtful gifts, each one made to be loved for years.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Button asChild size="lg" variant="secondary">
                <Link href="/shop">
                  Shop everything <ArrowRight />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section className="container-page mt-8 grid gap-3 sm:grid-cols-3 sm:gap-4">
        {[
          { icon: HandHeart, title: "Made by hand", text: "Every piece is cut and stitched in our studio.", tone: "bg-accent" },
          { icon: Leaf, title: "Natural wool felt", text: "Soft, durable and kind to little hands.", tone: "bg-secondary" },
          {
            icon: Truck,
            title: "Cash on delivery",
            text: config?.freeShippingThreshold
              ? `Free shipping on orders over ${formatMoney(config.freeShippingThreshold)}.`
              : "Pay when your parcel arrives.",
            tone: "bg-[oklch(0.92_0.04_30)]",
          },
        ].map(({ icon: Icon, title, text, tone }) => (
          <div key={title} className="flex items-start gap-4 rounded-[1.75rem] bg-card/80 p-5 ring-1 ring-foreground/5">
            <span className={`blob felt grid size-12 shrink-0 place-items-center text-foreground ${tone}`}>
              <Icon className="size-5" />
            </span>
            <div>
              <p className="text-[1.0625rem] font-semibold">{title}</p>
              <p className="text-[0.9375rem] text-muted-foreground">{text}</p>
            </div>
          </div>
        ))}
      </section>

      {!categories && (
        <section className="container-page mt-12">
          <div className="rounded-[2rem] bg-card/70 p-10 text-center text-muted-foreground">
            The shop is taking a short nap. Please check back in a moment.
          </div>
        </section>
      )}

      {tiles.length > 0 && (
        <section className="container-page mt-20">
          <SectionHeading eyebrow="Browse" title="Shop by category" href="/shop" />
          <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
            {tiles.map((c) => (
              <Link
                key={c.id}
                href={`/shop?category=${c.slug}`}
                className="group felt relative isolate aspect-[4/3] overflow-hidden rounded-[2rem] bg-accent ring-1 ring-foreground/5 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                {c.imageUrl && (
                  <img
                    src={c.imageUrl}
                    alt=""
                    loading="lazy"
                    className="absolute inset-0 -z-10 size-full object-cover transition duration-700 group-hover:scale-[1.06]"
                  />
                )}
                {/* Soft fade so the name reads on any photo. */}
                <div
                  aria-hidden
                  className="absolute inset-0 -z-10 bg-gradient-to-t from-[oklch(0.22_0.03_45/0.78)] via-[oklch(0.22_0.03_45/0.15)] to-transparent"
                />
                <div className="flex h-full items-end justify-between gap-3 p-4 sm:p-6">
                  <span className="font-display text-xl leading-tight font-semibold text-white drop-shadow-sm sm:text-2xl">
                    {c.name}
                  </span>
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white/20 text-white backdrop-blur-md transition duration-300 group-hover:rotate-45 group-hover:bg-white group-hover:text-foreground sm:size-11">
                    <ArrowUpRight className="size-4 sm:size-5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {featured && featured.items.length > 0 && (
        <section className="container-page mt-20">
          <SectionHeading eyebrow="Loved most" title="Our favourites" href="/shop" />
          <ProductGrid products={featured.items} />
        </section>
      )}

      {latest && latest.items.length > 0 && (
        <section className="container-page mt-20">
          <SectionHeading eyebrow="Just made" title="Fresh off the needle" href="/shop?sort=newest" />
          <ProductGrid products={latest.items} />
        </section>
      )}
    </>
  );
}
