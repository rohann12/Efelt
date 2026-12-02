import Link from "next/link";
import { Price } from "@/components/Price";
import type { ProductListItem } from "@/types";

export function ProductImage({ src, alt, className }: { src: string | null; alt: string; className?: string }) {
  return src ? (
    <img src={src} alt={alt} loading="lazy" className={className ?? "size-full object-cover"} />
  ) : (
    <div className="grid size-full place-items-center bg-muted text-3xl">🧶</div>
  );
}

export function ProductCard({ product }: { product: ProductListItem }) {
  const onSale = product.compareAtPrice !== null;
  return (
    <Link href={`/product/${product.slug}`} className="group flex flex-col gap-3 outline-none">
      <div className="relative aspect-[4/5] overflow-hidden rounded-[1.75rem] bg-muted shadow-[0_14px_30px_-22px_oklch(0.35_0.05_50/0.6)] ring-1 ring-foreground/5 transition duration-300 group-hover:-translate-y-1 group-hover:shadow-[0_22px_40px_-24px_oklch(0.35_0.05_50/0.7)] group-focus-visible:ring-[3px] group-focus-visible:ring-ring/50">
        <ProductImage
          src={product.image}
          alt={product.name}
          className={`size-full object-cover transition duration-500 group-hover:scale-[1.04] ${
            product.inStock ? "" : "grayscale-[60%]"
          }`}
        />
        <div className="absolute top-3 left-3 flex gap-1.5">
          {!product.inStock && (
            <span className="rounded-full bg-card/90 px-3 py-1 text-xs font-bold text-foreground backdrop-blur">
              Sold out
            </span>
          )}
          {product.inStock && onSale && (
            <span className="felt rounded-full bg-primary px-3 py-1 text-xs font-bold text-primary-foreground">Sale</span>
          )}
        </div>
      </div>
      <div className="flex flex-col gap-1 px-1">
        {product.category && (
          <span className="text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">
            {product.category.name}
          </span>
        )}
        <h3 className="line-clamp-2 font-sans text-base leading-snug font-semibold transition group-hover:text-primary">
          {product.name}
        </h3>
        <Price
          amount={product.minPrice}
          compareAt={product.compareAtPrice}
          from={product.minPrice !== product.maxPrice}
        />
      </div>
    </Link>
  );
}

export function ProductGrid({ products }: { products: ProductListItem[] }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4">
      {products.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </div>
  );
}
