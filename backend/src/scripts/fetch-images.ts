/**
 * Replaces placeholder images with real photos from Openverse (openverse.org), a
 * search engine for openly licensed images. Only photos whose licence allows both
 * commercial use and modification are used (CC0, Public Domain, CC BY, CC BY-SA), so
 * the shop may crop and resize them. A result is only accepted when every word of the
 * query appears in its title or tags, which keeps unrelated photos out. Files are downloaded to
 * public/uploads/catalog, their URLs are saved on products and categories, and
 * attribution (required by CC BY / BY-SA) is written to public/uploads/catalog/CREDITS.md.
 *
 *   pnpm seed:images            only items that still have placeholder images
 *   pnpm seed:images --force    re-fetch everything
 */
import fs from "node:fs/promises";
import path from "node:path";
import { eq } from "drizzle-orm";
import { env } from "../config/env";
import db, { pool } from "../db/drizzle";
import { categoriesTable, productsTable } from "../db/schema";

const OUT_DIR = path.join(process.cwd(), "public", "uploads", "catalog");
const PUBLIC_BASE = `${env.publicUrl}/uploads/catalog`;
const USER_AGENT = "felt-store-image-seed/1.0";
const MAX_BYTES = 4 * 1024 * 1024;
const IMAGES_PER_PRODUCT = 2;
const force = process.argv.includes("--force");

/**
 * Search terms per item, tried in order. Every word of a term must appear in the
 * photo's title or tags (plurals are fine), so keep terms short and specific.
 */
const PRODUCT_QUERIES: Record<string, string[]> = {
  "felt-bunny-plush": ["felt bunny", "felt rabbit", "felted bunny"],
  "felt-fox-finger-puppet-set": ["felt finger puppet", "felt fox", "felt puppet"],
  "felt-play-food-breakfast-set": ["felt play food", "felt food", "felt egg", "felt toast"],
  "felt-ball-garland": ["felt ball garland", "felt garland", "felt ball"],
  "round-felt-ball-rug": ["felt ball rug", "felt rug", "felt ball"],
  "felt-coasters-set-of-6": ["felt coaster", "wool coaster", "felted coaster"],
  "felt-storage-basket": ["felt basket", "felted basket", "felt bowl"],
  "felt-star-ornaments-set-of-4": ["felt star", "felted star", "felt ornament"],
  "felt-heart-hanging": ["felt heart garland", "felt heart", "felted heart"],
  "felt-flower-hair-clips": ["felt flower clip", "felt flower", "felt hair"],
  "felt-laptop-sleeve": ["felt laptop", "felt sleeve", "felt case"],
  "felt-keychain-charms": ["felt keychain", "felt key", "felt charm", "felt brooch"],
  "kraft-paper-notebook": ["kraft notebook", "handmade notebook", "notebook"],
  "felt-pencil-case": ["felt pencil case", "felt pouch", "felt case"],
  "handmade-gift-box": ["handmade gift box", "gift box", "wrapped gift"],
  "gift-card": ["gift card", "gift tag"],
};

const CATEGORY_QUERIES: Record<string, string[]> = {
  felt: ["wool felt", "felt craft", "felting"],
  toys: ["felt toy", "felt animal"],
  "home-decor": ["felt ball", "felt garland", "felt cushion"],
  ornaments: ["felt ornament", "felt christmas"],
  accessories: ["felt brooch", "felt flower"],
  stationery: ["notebook", "stationery"],
  gifts: ["wrapped gift", "gift box"],
};

interface OpenverseImage {
  id: string;
  title: string | null;
  url: string;
  foreign_landing_url: string;
  creator: string | null;
  creator_url: string | null;
  license: string;
  license_version: string | null;
  license_url: string | null;
  width: number | null;
  height: number | null;
  filesize: number | null;
  tags: { name: string }[] | null;
  /** Often null (e.g. Flickr); only set by some providers. */
  category: string | null;
}

interface Credit {
  file: string;
  usedFor: string;
  title: string;
  creator: string;
  license: string;
  licenseUrl: string;
  source: string;
}

const usedIds = new Set<string>();
const credits: Credit[] = [];

/** "balls" → "ball", "puppets" → "puppet": lets a query word match either form. */
const stem = (w: string) => w.toLowerCase().replace(/(es|s)$/, "");

function matchesAllWords(img: OpenverseImage, query: string) {
  const text = [img.title ?? "", ...(img.tags ?? []).map((t) => t.name)].join(" ").toLowerCase();
  return query.split(/s+/).every((w) => text.includes(stem(w)));
}

async function search(query: string): Promise<OpenverseImage[]> {
  const found: OpenverseImage[] = [];
  for (const page of [1, 2]) {
    const qs = new URLSearchParams({
      q: query,
      license_type: "commercial,modification",
      mature: "false",
      page_size: "20",
      page: String(page),
    });
    const res = await fetch(`https://api.openverse.org/v1/images/?${qs}`, {
      headers: { "User-Agent": USER_AGENT },
    });
    if (!res.ok) {
      if (page > 1) break;
      throw new Error(`Openverse search "${query}" failed: HTTP ${res.status}`);
    }
    const body = (await res.json()) as { results: OpenverseImage[]; page_count: number };
    found.push(...body.results);
    if (body.page_count <= page) break;
  }
  return found.filter((r) => {
    const w = r.width ?? 0;
    const h = r.height ?? 0;
    const ratio = w && h ? w / h : 1;
    return (
      !usedIds.has(r.id) &&
      matchesAllWords(r, query) &&
      r.category !== "illustration" &&
      r.category !== "digitized_artwork" &&
      (!w || w >= 600) &&
      (!h || h >= 450) &&
      ratio >= 0.6 &&
      ratio <= 1.8 &&
      (!r.filesize || r.filesize <= MAX_BYTES)
    );
  });
}

const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

async function download(img: OpenverseImage, baseName: string): Promise<string | null> {
  try {
    const res = await fetch(img.url, { headers: { "User-Agent": USER_AGENT }, redirect: "follow" });
    if (!res.ok) return null;
    const type = (res.headers.get("content-type") ?? "").split(";")[0].trim();
    const ext = EXT[type];
    if (!ext) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 15_000 || buf.length > MAX_BYTES) return null;
    const file = `${baseName}.${ext}`;
    await fs.writeFile(path.join(OUT_DIR, file), buf);
    return file;
  } catch {
    return null;
  }
}

function licenseName(img: OpenverseImage) {
  const l = img.license.toLowerCase();
  if (l === "cc0") return "CC0 1.0";
  if (l === "pdm") return "Public Domain Mark";
  return `CC ${l.toUpperCase()} ${img.license_version ?? ""}`.trim();
}

/** Finds and downloads up to `count` images, trying each query in turn. */
async function fetchImages(slug: string, label: string, queries: string[], count: number) {
  const urls: string[] = [];
  for (const q of queries) {
    if (urls.length >= count) break;
    let results: OpenverseImage[];
    try {
      results = await search(q);
    } catch (err) {
      console.warn(`  ! ${(err as Error).message}`);
      continue;
    }
    for (const img of results) {
      if (urls.length >= count) break;
      const file = await download(img, `${slug}-${urls.length + 1}`);
      if (!file) continue;
      usedIds.add(img.id);
      urls.push(`${PUBLIC_BASE}/${file}`);
      credits.push({
        file,
        usedFor: label,
        title: img.title?.trim() || "Untitled",
        creator: img.creator?.trim() || "Unknown",
        license: licenseName(img),
        licenseUrl: img.license_url ?? "",
        source: img.foreign_landing_url,
      });
    }
  }
  return urls;
}

const isPlaceholder = (url: string | null | undefined) => !url || url.includes("placehold.co");

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });

  const products = await db.select().from(productsTable);
  for (const p of products) {
    if (!force && p.images.length && !p.images.every(isPlaceholder)) continue;
    const queries = PRODUCT_QUERIES[p.slug] ?? [p.name.replace(/\(.*?\)/g, "").trim()];
    const urls = await fetchImages(p.slug, `Product: ${p.name}`, queries, IMAGES_PER_PRODUCT);
    if (urls.length) {
      await db.update(productsTable).set({ images: urls }).where(eq(productsTable.id, p.id));
      console.log(`✓ ${p.name}: ${urls.length} image(s)`);
    } else {
      console.warn(`✗ ${p.name}: no suitable image found, kept existing`);
    }
  }

  const categories = await db.select().from(categoriesTable);
  for (const c of categories) {
    if (!force && !isPlaceholder(c.imageUrl)) continue;
    const queries = CATEGORY_QUERIES[c.slug] ?? [c.name];
    const [url] = await fetchImages(`category-${c.slug}`, `Category: ${c.name}`, queries, 1);
    if (url) {
      await db.update(categoriesTable).set({ imageUrl: url }).where(eq(categoriesTable.id, c.id));
      console.log(`✓ Category ${c.name}`);
    } else {
      console.warn(`✗ Category ${c.name}: no suitable image found, kept existing`);
    }
  }

  await writeCredits(await removeUnusedFiles());
}

/** Deletes downloaded files no product or category points to; returns the files in use. */
async function removeUnusedFiles() {
  const [products, categories] = await Promise.all([
    db.select({ images: productsTable.images }).from(productsTable),
    db.select({ imageUrl: categoriesTable.imageUrl }).from(categoriesTable),
  ]);
  const prefix = `${PUBLIC_BASE}/`;
  const inUse = new Set(
    [...products.flatMap((p) => p.images), ...categories.map((c) => c.imageUrl ?? "")]
      .filter((u) => u.startsWith(prefix))
      .map((u) => u.slice(prefix.length)),
  );
  for (const file of await fs.readdir(OUT_DIR)) {
    if (file.endsWith(".md") || file.endsWith(".json") || inUse.has(file)) continue;
    await fs.rm(path.join(OUT_DIR, file));
  }
  return inUse;
}

const row = (c: Credit) =>
  `| ${c.file} | ${c.usedFor} | ${c.title.replace(/|/g, "/")} | ${c.creator.replace(/|/g, "/")} | ` +
  `${c.licenseUrl ? `[${c.license}](${c.licenseUrl})` : c.license} | [link](${c.source}) |`;

/** Merges this run's credits with earlier ones and writes credits.json + CREDITS.md. */
async function writeCredits(inUse: Set<string>) {
  let previous: Credit[] = [];
  try {
    previous = JSON.parse(await fs.readFile(path.join(OUT_DIR, "credits.json"), "utf8")) as Credit[];
  } catch {
    // First run.
  }
  const byFile = new Map([...previous, ...credits].map((c) => [c.file, c]));
  const all = [...byFile.values()]
    .filter((c) => inUse.has(c.file))
    .sort((a, b) => a.file.localeCompare(b.file));
  await fs.writeFile(path.join(OUT_DIR, "credits.json"), JSON.stringify(all, null, 2));
  const md = [
    "# Image credits",
    "",
    "Catalogue photos found through Openverse (https://openverse.org), under licences that allow",
    "commercial use. CC BY and CC BY-SA require crediting the creator; keep this file (or show",
    "these credits on the site) while the images are in use.",
    "",
    "| File | Used for | Title | Creator | Licence | Source |",
    "| --- | --- | --- | --- | --- | --- |",
    ...all.map(row),
    "",
  ];
  await fs.writeFile(path.join(OUT_DIR, "CREDITS.md"), md.join("\n"));
  console.log(`\nCredits written to public/uploads/catalog/CREDITS.md (${all.length} images)`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
