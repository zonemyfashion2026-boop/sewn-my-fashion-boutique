import { COLLECTIONS } from "./taxonomy";
import type { CategorySlug } from "./types";

export interface CategoryInfo {
  slug: CategorySlug;
  label: string;
  title: string;
  blurb: string;
  /** Picture for the category, or null to show the brand monogram effect instead. */
  image: string | null;
}

export const CATEGORIES: CategoryInfo[] = COLLECTIONS.map((c) => ({ ...c, title: c.slug === "kids" ? c.label : `${c.label} Collection`, image: null }));

export function getCategory(slug: string): CategoryInfo | undefined {
  const aliases: Record<string, string> = { "western-wear": "tops", kurtha: "traditional-wear", sarees: "traditional-wear", jewellery: "accessories", stationery: "accessories" };
  const canonical = aliases[slug] ?? slug;
  return CATEGORIES.find((c) => c.slug === canonical);
}
