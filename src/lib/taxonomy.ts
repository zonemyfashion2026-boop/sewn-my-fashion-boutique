import type { Product } from "./types";

export const CATEGORY_SLUGS = ["kurtha", "sarees", "western-wear", "jewellery", "footwear", "kids", "accessories", "stationery"] as const;
export const SUBCATEGORY_SLUGS = ["jeans", "tops", "korean-wear", "boys", "girls"] as const;
export const COLLECTIONS = [
  { slug: "kurtha", label: "Kurtha", blurb: "Everyday elegance, beautifully chosen." },
  { slug: "sarees", label: "Sarees", blurb: "Timeless drapes for every occasion." },
  { slug: "western-wear", label: "Western Wear", blurb: "Jeans, tops and Korean-inspired styles." },
  { slug: "jewellery", label: "Jewellery", blurb: "Finishing touches with a little sparkle." },
  { slug: "footwear", label: "Footwear", blurb: "Find your perfect pair." },
  { slug: "kids", label: "Kids", blurb: "Little favourites for boys and girls." },
  { slug: "accessories", label: "Accessories", blurb: "Details that complete your look." },
  { slug: "stationery", label: "Stationery", blurb: "Essentials for school, work and creativity." },
] as const;

export function subcategoriesFor(category: string) {
  if (category === "western-wear") return [{ slug: "jeans", label: "Jeans" }, { slug: "tops", label: "Tops" }, { slug: "korean-wear", label: "Korean Wear" }] as const;
  if (category === "kids") return [{ slug: "boys", label: "Boys" }, { slug: "girls", label: "Girls" }] as const;
  return [];
}

/** Preserve old products and codes while moving their listings under Western Wear. */
export function normalizeProduct(product: Omit<Product, "category"> & { category: string }): Product {
  if (product.category === "jeans" || product.category === "tops") return { ...product, category: "western-wear", subcategory: product.category };
  if (product.category === "combo") return { ...product, category: "western-wear", subcategory: "" };
  const category = CATEGORY_SLUGS.find((slug) => slug === product.category) ?? "western-wear";
  return { ...product, category };
}

export function availableSizes(products: Product[]) {
  return [...new Set(products.filter((p) => p.active && !p.booked).flatMap((p) => p.sizes.filter((s) => s.stock > 0).map((s) => s.size)))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
}

export function matchesSize(product: Product, size: string) {
  return !!size && product.active && !product.booked && product.sizes.some((s) => s.size === size && s.stock > 0);
}