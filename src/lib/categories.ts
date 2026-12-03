import { COLLECTIONS } from "./taxonomy";
import type { CategorySlug } from "./types";
import offers from "@/assets/collection-offers.jpg";
import combo from "@/assets/collection-combo.jpg";
import jeans from "@/assets/collection-jeans.jpg";
import tops from "@/assets/collection-tops.jpg";
import traditional from "@/assets/collection-traditional-wear.jpg";
import footwear from "@/assets/collection-footwear.jpg";
import accessories from "@/assets/collection-accessories.jpg";
import kids from "@/assets/collection-kids.jpg";
import innerWear from "@/assets/collection-inner-wear.jpg";

export interface CategoryInfo {
  slug: CategorySlug;
  label: string;
  title: string;
  blurb: string;
  /** Picture for the category, or null to show the brand monogram effect instead. */
  image: string | null;
}

const COLLECTION_IMAGES: Record<CategorySlug, string> = {
  offers, combo, jeans, tops,
  "traditional-wear": traditional, footwear, accessories,
  kids, "inner-wear": innerWear,
};

export const CATEGORIES: CategoryInfo[] = COLLECTIONS.map((c) => ({ ...c, title: c.slug === "kids" ? c.label : `${c.label} Collection`, image: COLLECTION_IMAGES[c.slug] }));

export function getCategory(slug: string): CategoryInfo | undefined {
  const aliases: Record<string, string> = { "western-wear": "tops", kurtha: "traditional-wear", sarees: "traditional-wear", jewellery: "accessories", stationery: "accessories" };
  const canonical = aliases[slug] ?? slug;
  return CATEGORIES.find((c) => c.slug === canonical);
}
