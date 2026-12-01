import jeansImg from "@/assets/category-jeans.jpg";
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

export const CATEGORIES: CategoryInfo[] = COLLECTIONS.map((c) => ({ ...c, title: `${c.label} Collection`, image: c.slug === "western-wear" ? jeansImg : null }));

export function getCategory(slug: string): CategoryInfo | undefined {
  const canonical = ["combo", "jeans", "tops"].includes(slug) ? "western-wear" : slug;
  return CATEGORIES.find((c) => c.slug === canonical);
}
