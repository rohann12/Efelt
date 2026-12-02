import Link from "next/link";
import { Badge } from "@/components/ui/card";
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
    <Link
      href={`/product/${product.slug}`}
      className="group flex flex-col overflow-hidden rounded-xl border bg-card shadow-xs transition hover:-translate-y-0.5 hover:shadow-md"
    >
      <div className="relative aspect-square overflow-hidden bg-muted">
        <ProductImage
          src={product.image}
          alt={product.name}
          className="size-full object-cover transition duration-300 group-hover:scale-105"
        />
        <div className="absolute top-2 left-2 flex gap-1">
          {!product.inStock && <Badge className="bg-foreground/80 text-background">Sold out</Badge>}
          {product.inStock && onSale && <Badge className="bg-primary text-primary-foreground">Sale</Badge>}
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3 sm:p-4">
        {product.category && (
          <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            {product.category.name}
          </span>
        )}
        <h3 className="line-clamp-2 font-sans text-sm font-semibold sm:text-base">{product.name}</h3>
        <Price
          className="mt-auto pt-1"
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
    <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
      {products.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </div>
  );
}
