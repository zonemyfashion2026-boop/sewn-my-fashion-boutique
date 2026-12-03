import { COLLECTIONS } from "./taxonomy";
import type { CategorySlug } from "./types";
import offers from "@/assets/collection-offers.webp.asset.json";
import combo from "@/assets/collection-combo.webp.asset.json";
import jeans from "@/assets/collection-jeans.webp.asset.json";
import tops from "@/assets/collection-tops.webp.asset.json";
import traditional from "@/assets/collection-traditional-wear.webp.asset.json";
import footwear from "@/assets/collection-footwear.webp.asset.json";
import accessories from "@/assets/collection-accessories.webp.asset.json";
import kids from "@/assets/collection-kids.webp.asset.json";
import innerWear from "@/assets/collection-inner-wear.webp.asset.json";

export interface CategoryInfo {
  slug: CategorySlug;
  label: string;
  title: string;
  blurb: string;
  /** Picture for the category, or null to show the brand monogram effect instead. */
  image: string | null;
}

const COLLECTION_IMAGES: Record<CategorySlug, string> = {
  offers: offers.url, combo: combo.url, jeans: jeans.url, tops: tops.url,
  "traditional-wear": traditional.url, footwear: footwear.url, accessories: accessories.url,
  kids: kids.url, "inner-wear": innerWear.url,
};

export const CATEGORIES: CategoryInfo[] = COLLECTIONS.map((c) => ({ ...c, title: c.slug === "kids" ? c.label : `${c.label} Collection`, image: COLLECTION_IMAGES[c.slug] }));

export function getCategory(slug: string): CategoryInfo | undefined {
  const aliases: Record<string, string> = { "western-wear": "tops", kurtha: "traditional-wear", sarees: "traditional-wear", jewellery: "accessories", stationery: "accessories" };
  const canonical = aliases[slug] ?? slug;
  return CATEGORIES.find((c) => c.slug === canonical);
}
