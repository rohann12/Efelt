import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { ProductPurchase } from "./ProductPurchase";
import { ProductGrid } from "@/components/ProductCard";
import { serverGet } from "@/lib/server-api";
import type { ProductDetail, ProductPage } from "@/types";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const product = await serverGet<ProductDetail>(`/products/${encodeURIComponent(slug)}`);
  if (!product) return { title: "Product not found" };
  return {
    title: product.name,
    description: product.description.slice(0, 160),
    openGraph: { title: product.name, images: product.images.slice(0, 1) },
  };
}

export default async function ProductPageView({ params }: { params: Params }) {
  const { slug } = await params;
  const product = await serverGet<ProductDetail>(`/products/${encodeURIComponent(slug)}`);
  if (!product) notFound();

  const related = product.category
    ? await serverGet<ProductPage>(`/products?category=${product.category.slug}&limit=5`)
    : null;
  const relatedItems = related?.items.filter((p) => p.id !== product.id).slice(0, 4) ?? [];

  return (
    <div className="container-page py-6 sm:py-10">
      <nav className="mb-6 flex items-center gap-1 text-sm text-muted-foreground" aria-label="Breadcrumb">
        <Link href="/shop" className="hover:text-foreground">
          Shop
        </Link>
        {product.category && (
          <>
            <ChevronRight className="size-4" />
            <Link href={`/shop?category=${product.category.slug}`} className="hover:text-foreground">
              {product.category.name}
            </Link>
          </>
        )}
        <ChevronRight className="size-4" />
        <span className="truncate text-foreground">{product.name}</span>
      </nav>

      <ProductPurchase product={product} />

      {relatedItems.length > 0 && (
        <section className="mt-16">
          <h2 className="mb-5 text-2xl font-semibold">You might also like</h2>
          <ProductGrid products={relatedItems} />
        </section>
      )}
    </div>
  );
}
