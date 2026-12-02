import type { Product } from "./types";

export const CATEGORY_SLUGS = ["offers", "combo", "jeans", "tops", "traditional-wear", "footwear", "accessories", "kids", "inner-wear"] as const;
export const SUBCATEGORY_SLUGS = ["diwali", "christmas", "combo-599", "combo-799", "combo-999", "combo-750", "combo-1111", "combo-1999", "baggy", "narrow", "korean-tops", "western-tops", "t-shirt", "cardigan", "shirts", "sarees", "kurtis", "two-piece", "three-piece", "slippers", "shoes", "jewellery", "bags", "watches", "makeup", "boys", "girls"] as const;
export const COLLECTIONS = [
  { slug: "offers", label: "Offers", blurb: "Diwali and Christmas specials." },
  { slug: "combo", label: "Combo", blurb: "Your favourite styles, together." },
  { slug: "jeans", label: "Jeans", blurb: "Baggy and narrow fits." },
  { slug: "tops", label: "Tops", blurb: "Korean tops, western tops, tees, cardigans and shirts." },
  { slug: "traditional-wear", label: "Traditional Wear", blurb: "Sarees, kurtis and beautifully paired sets." },
  { slug: "footwear", label: "Footwear", blurb: "Find your perfect pair." },
  { slug: "accessories", label: "Accessories", blurb: "Jewellery, bags, watches and makeup." },
  { slug: "kids", label: "Kids Collection", blurb: "Little favourites for boys and girls." },
  { slug: "inner-wear", label: "Inner Wears", blurb: "Everyday comfort essentials." },
] as const;

export const BUNDLE_PLANS = [
  { category: "offers", slug: "diwali", label: "Diwali Offer", price: 999, contents: "14+1 tops with a free gift" },
  { category: "offers", slug: "christmas", label: "Christmas Offer", price: 1999, contents: "2 baggy jeans + 2 narrow jeans + 10 tops + 1 free saree" },
  { category: "combo", slug: "combo-599", label: "₹599 Combo", price: 599, contents: "1 narrow jean + 3 tops" },
  { category: "combo", slug: "combo-799", label: "₹799 Combo", price: 799, contents: "1 baggy jean + 3 tops" },
  { category: "combo", slug: "combo-999", label: "₹999 Combo", price: 999, contents: "14+1 tops" },
  { category: "combo", slug: "combo-750", label: "₹750 Combo", price: 750, contents: "2 narrow jeans + 3 tops" },
  { category: "combo", slug: "combo-1111", label: "₹1111 Combo", price: 1111, contents: "2 baggy jeans + 3 tops" },
  { category: "combo", slug: "combo-1999", label: "₹1999 Combo", price: 1999, contents: "2 baggy jeans + 1 narrow jean + 10 tops" },
] as const;

export function subcategoriesFor(category: string) {
  if (category === "offers" || category === "combo") return BUNDLE_PLANS.filter((p) => p.category === category);
  if (category === "jeans") return [{ slug: "baggy", label: "Baggy" }, { slug: "narrow", label: "Narrow" }] as const;
  if (category === "tops") return [{ slug: "korean-tops", label: "Korean Tops" }, { slug: "western-tops", label: "Western Tops" }, { slug: "t-shirt", label: "T-shirt" }, { slug: "cardigan", label: "Cardigan" }, { slug: "shirts", label: "Shirts" }] as const;
  if (category === "traditional-wear") return [{ slug: "sarees", label: "Sarees" }, { slug: "kurtis", label: "Kurtis" }, { slug: "two-piece", label: "2-Piece Sets" }, { slug: "three-piece", label: "3-Piece Sets" }] as const;
  if (category === "footwear") return [{ slug: "slippers", label: "Slippers" }, { slug: "shoes", label: "Shoes" }] as const;
  if (category === "accessories") return [{ slug: "jewellery", label: "Jewellery" }, { slug: "bags", label: "Bags" }, { slug: "watches", label: "Watches" }, { slug: "makeup", label: "Makeup Products" }] as const;
  if (category === "kids") return [{ slug: "boys", label: "Boys Collection" }, { slug: "girls", label: "Girls Collection" }] as const;
  return [];
}

/** Reorganize legacy listings without changing product IDs, codes, images or stock. */
export function normalizeProduct(product: Omit<Product, "category" | "subcategory"> & { category: string; subcategory?: string }): Product {
  let category = product.category;
  let subcategory = product.subcategory ?? "";
  if (category === "western-wear") {
    category = subcategory === "jeans" ? "jeans" : "tops";
    subcategory = subcategory === "korean-wear" ? "korean-tops" : "";
  }
  if (category === "kurtha" || category === "sarees") { subcategory = category === "kurtha" ? "kurtis" : "sarees"; category = "traditional-wear"; }
  if (category === "jewellery") { category = "accessories"; subcategory = "jewellery"; }
  if (category === "stationery") { category = "accessories"; subcategory = ""; }
  const canonical = CATEGORY_SLUGS.find((slug) => slug === category) ?? "accessories";
  const validSub = subcategoriesFor(canonical).find((s) => s.slug === subcategory)?.slug ?? "";
  return { ...product, category: canonical, subcategory: validSub };
}

export function availableSizes(products: Product[]) {
  return [...new Set(products.filter((p) => p.active && !p.booked).flatMap((p) => p.sizes.filter((s) => s.stock > 0).map((s) => s.size)))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
}

export function matchesSize(product: Product, size: string) {
  return !!size && product.active && !product.booked && product.sizes.some((s) => s.size === size && s.stock > 0);
}