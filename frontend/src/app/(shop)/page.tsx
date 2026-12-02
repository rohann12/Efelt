import Link from "next/link";
import { ArrowRight, HandHeart, Leaf, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProductGrid } from "@/components/ProductCard";
import { serverGet } from "@/lib/server-api";
import { formatMoney } from "@/lib/utils";
import type { Category, ProductPage } from "@/types";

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
        <div className="stitch relative overflow-hidden rounded-3xl bg-primary px-6 py-14 text-primary-foreground sm:px-12 sm:py-20">
          <div className="max-w-xl">
            <p className="mb-3 text-sm font-semibold tracking-widest uppercase opacity-80">Handmade, small batch</p>
            <h1 className="text-4xl leading-tight font-semibold sm:text-5xl">Soft little things, stitched by hand.</h1>
            <p className="mt-4 text-base opacity-90 sm:text-lg">
              Felt toys, cosy decor, ornaments and thoughtful gifts, each one made to be loved for years.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" variant="secondary">
                <Link href="/shop">
                  Shop everything <ArrowRight />
                </Link>
              </Button>
            </div>
          </div>
          <div aria-hidden className="pointer-events-none absolute -right-10 -bottom-16 hidden text-[220px] leading-none opacity-20 md:block">
            🧶
          </div>
        </div>
      </section>

      <section className="container-page mt-8 grid gap-3 sm:grid-cols-3">
        {[
          { icon: HandHeart, title: "Made by hand", text: "Every piece is cut and stitched in our studio." },
          { icon: Leaf, title: "Natural wool felt", text: "Soft, durable and kind to little hands." },
          {
            icon: Truck,
            title: "Cash on delivery",
            text: config?.freeShippingThreshold
              ? `Free shipping on orders over ${formatMoney(config.freeShippingThreshold)}.`
              : "Pay when your parcel arrives.",
          },
        ].map(({ icon: Icon, title, text }) => (
          <div key={title} className="flex items-start gap-3 rounded-xl border bg-card p-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-secondary-foreground">
              <Icon className="size-5" />
            </span>
            <div>
              <p className="font-semibold">{title}</p>
              <p className="text-sm text-muted-foreground">{text}</p>
            </div>
          </div>
        ))}
      </section>

      {!categories && (
        <section className="container-page mt-12">
          <div className="rounded-xl border border-dashed p-8 text-center text-muted-foreground">
            The shop is taking a short nap. Please check back in a moment.
          </div>
        </section>
      )}

      {tiles.length > 0 && (
        <section className="container-page mt-14">
          <h2 className="mb-5 text-2xl font-semibold sm:text-3xl">Shop by category</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5">
            {tiles.map((c) => (
              <Link
                key={c.id}
                href={`/shop?category=${c.slug}`}
                className="group relative aspect-[4/3] overflow-hidden rounded-xl bg-accent"
              >
                {c.imageUrl && (
                  <img
                    src={c.imageUrl}
                    alt=""
                    className="size-full object-cover transition duration-300 group-hover:scale-105"
                  />
                )}
                <span className="absolute inset-x-3 bottom-3 rounded-lg bg-card/95 px-3 py-2 text-sm font-semibold shadow-sm sm:text-base">
                  {c.name}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {featured && featured.items.length > 0 && (
        <section className="container-page mt-14">
          <div className="mb-5 flex items-end justify-between">
            <h2 className="text-2xl font-semibold sm:text-3xl">Our favourites</h2>
            <Link href="/shop" className="text-sm font-semibold text-primary hover:underline">
              View all
            </Link>
          </div>
          <ProductGrid products={featured.items} />
        </section>
      )}

      {latest && latest.items.length > 0 && (
        <section className="container-page mt-14">
          <h2 className="mb-5 text-2xl font-semibold sm:text-3xl">Fresh off the needle</h2>
          <ProductGrid products={latest.items} />
        </section>
      )}
    </>
  );
}
