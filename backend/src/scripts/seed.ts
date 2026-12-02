/**
 * Adds sample categories and products. Safe to run more than once: it does
 * nothing when categories already exist.
 *
 *   pnpm seed
 */
import { count } from "drizzle-orm";
import db, { pool } from "../db/drizzle";
import { categoriesTable } from "../db/schema";
import CategoryRepo from "../db/repository/CategoryRepo";
import ProductRepo from "../db/repository/ProductRepo";

const img = (text: string, bg = "EAD7C3", fg = "7A4434") =>
  `https://placehold.co/800x800/${bg}/${fg}/png?text=${encodeURIComponent(text)}`;

type SeedVariant = { name: string; price: number; stock: number; compareAtPrice?: number };
type SeedProduct = {
  name: string;
  category: string;
  description: string;
  featured?: boolean;
  variants: SeedVariant[];
};

/** Prices are in minor units: 49900 = 499.00 */
const PRODUCTS: SeedProduct[] = [
  {
    name: "Felt Bunny Plush",
    category: "Toys",
    featured: true,
    description: "Hand-stitched wool felt bunny with embroidered face. About 20 cm tall. Safe for ages 3+.",
    variants: [
      { name: "Cream", price: 89900, stock: 8 },
      { name: "Blush Pink", price: 89900, stock: 5 },
      { name: "Grey", price: 89900, stock: 0 },
    ],
  },
  {
    name: "Felt Fox Finger Puppet Set",
    category: "Toys",
    description: "Set of five woodland finger puppets: fox, owl, bear, rabbit and hedgehog.",
    variants: [{ name: "Default", price: 129900, compareAtPrice: 149900, stock: 12 }],
  },
  {
    name: "Felt Play Food Breakfast Set",
    category: "Toys",
    featured: true,
    description: "Pretend-play breakfast: eggs, toast, bacon and pancakes made from soft felt.",
    variants: [{ name: "Default", price: 159900, stock: 6 }],
  },
  {
    name: "Felt Ball Garland",
    category: "Home Decor",
    featured: true,
    description: "Two metres of hand-rolled 2 cm felt balls on cotton string.",
    variants: [
      { name: "Rainbow", price: 69900, stock: 15 },
      { name: "Neutral", price: 69900, stock: 9 },
      { name: "Pastel", price: 69900, stock: 2 },
    ],
  },
  {
    name: "Round Felt Ball Rug",
    category: "Home Decor",
    description: "Hand-sewn felt ball rug. Soft underfoot and naturally slip-resistant.",
    variants: [
      { name: "60 cm", price: 349900, stock: 4 },
      { name: "90 cm", price: 589900, stock: 2 },
    ],
  },
  {
    name: "Felt Coasters (Set of 6)",
    category: "Home Decor",
    description: "Thick 5 mm wool felt coasters that protect surfaces and absorb drips.",
    variants: [
      { name: "Charcoal", price: 49900, stock: 20 },
      { name: "Mustard", price: 49900, stock: 14 },
    ],
  },
  {
    name: "Felt Storage Basket",
    category: "Home Decor",
    description: "Sturdy felt basket with leather handles, perfect for toys, yarn or plants.",
    variants: [
      { name: "Small", price: 119900, stock: 7 },
      { name: "Large", price: 179900, stock: 3 },
    ],
  },
  {
    name: "Felt Star Ornaments (Set of 4)",
    category: "Ornaments",
    featured: true,
    description: "Embroidered felt stars with hanging loops. Lovely on a tree or a wall.",
    variants: [{ name: "Default", price: 59900, stock: 25 }],
  },
  {
    name: "Felt Heart Hanging",
    category: "Ornaments",
    description: "Stacked felt hearts on a twine hanger. About 45 cm long.",
    variants: [{ name: "Default", price: 39900, compareAtPrice: 49900, stock: 18 }],
  },
  {
    name: "Felt Flower Hair Clips",
    category: "Accessories",
    description: "Pair of felt flower hair clips on metal alligator clips.",
    variants: [
      { name: "Daisy", price: 29900, stock: 30 },
      { name: "Rose", price: 29900, stock: 22 },
    ],
  },
  {
    name: "Felt Laptop Sleeve",
    category: "Accessories",
    description: "Padded wool felt sleeve with button closure.",
    variants: [
      { name: '13"', price: 149900, stock: 6 },
      { name: '15"', price: 169900, stock: 4 },
    ],
  },
  {
    name: "Felt Keychain Charms",
    category: "Accessories",
    description: "Little felt charms (cat, cactus, cloud) on a brass keyring.",
    variants: [
      { name: "Cat", price: 19900, stock: 40 },
      { name: "Cactus", price: 19900, stock: 35 },
      { name: "Cloud", price: 19900, stock: 1 },
    ],
  },
  {
    name: "Kraft Paper Notebook",
    category: "Stationery",
    description: "A5 dot-grid notebook with a felt-patch cover, 120 pages.",
    variants: [{ name: "Default", price: 34900, stock: 50 }],
  },
  {
    name: "Felt Pencil Case",
    category: "Stationery",
    description: "Zip-up felt pencil case with an embroidered initial patch.",
    variants: [{ name: "Default", price: 44900, stock: 16 }],
  },
  {
    name: "Handmade Gift Box",
    category: "Gifts",
    featured: true,
    description: "A curated box with a felt ornament, coaster set and a handwritten card.",
    variants: [
      { name: "Small", price: 149900, stock: 10 },
      { name: "Deluxe", price: 249900, compareAtPrice: 279900, stock: 5 },
    ],
  },
  {
    name: "Gift Card",
    category: "Gifts",
    description: "Can't decide? Let them choose. Delivered as a printed card in the parcel.",
    variants: [
      { name: "1,000", price: 100000, stock: 999 },
      { name: "2,500", price: 250000, stock: 999 },
    ],
  },
];

async function main() {
  const [{ total }] = await db.select({ total: count() }).from(categoriesTable);
  if (total > 0) {
    console.log("Categories already exist; skipping seed.");
    return;
  }

  const felt = await CategoryRepo.create({
    name: "Felt",
    description: "Everything handmade from wool felt.",
    imageUrl: img("Felt"),
    parentId: null,
    sortOrder: 0,
    isActive: true,
  });

  const defs: { name: string; parentId: string | null; sortOrder: number }[] = [
    { name: "Toys", parentId: felt.id, sortOrder: 0 },
    { name: "Home Decor", parentId: felt.id, sortOrder: 1 },
    { name: "Ornaments", parentId: felt.id, sortOrder: 2 },
    { name: "Accessories", parentId: felt.id, sortOrder: 3 },
    { name: "Stationery", parentId: null, sortOrder: 1 },
    { name: "Gifts", parentId: null, sortOrder: 2 },
  ];
  const byName = new Map<string, string>();
  for (const d of defs) {
    const c = await CategoryRepo.create({
      ...d,
      description: null,
      imageUrl: img(d.name),
      isActive: true,
    });
    byName.set(d.name, c.id);
  }

  for (const p of PRODUCTS) {
    await ProductRepo.create({
      name: p.name,
      description: p.description,
      categoryId: byName.get(p.category) ?? null,
      images: [img(p.name), img(`${p.name} 2`, "D9C7B0", "5A3A2E")],
      isActive: true,
      isFeatured: Boolean(p.featured),
      variants: p.variants.map((v) => ({
        name: v.name,
        sku: null,
        price: v.price,
        compareAtPrice: v.compareAtPrice ?? null,
        stock: v.stock,
      })),
    });
  }
  console.log(`Seeded ${defs.length + 1} categories and ${PRODUCTS.length} products.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
