/** Shop filters as they appear in the URL. Shared by the server page and the client toolbar. */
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

/** Builds a /shop URL from params; page 1 and the default sort are left out. */
export function shopHref(p: Partial<ShopParams>) {
  const qs = new URLSearchParams();
  if (p.q) qs.set("q", p.q);
  if (p.category) qs.set("category", p.category);
  if (p.min) qs.set("min", p.min);
  if (p.max) qs.set("max", p.max);
  if (p.inStock) qs.set("inStock", "true");
  if (p.sort && p.sort !== "newest") qs.set("sort", p.sort);
  if (p.page && p.page > 1) qs.set("page", String(p.page));
  return `/shop${qs.size ? `?${qs}` : ""}`;
}
