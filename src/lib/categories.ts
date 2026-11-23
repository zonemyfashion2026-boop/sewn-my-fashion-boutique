import comboImg from "@/assets/category-combo.jpg";
import jeansImg from "@/assets/category-jeans.jpg";
import type { CategorySlug } from "./types";

export interface CategoryInfo {
  slug: CategorySlug;
  label: string;
  title: string;
  blurb: string;
  /** Picture for the category, or null to show the brand monogram effect instead. */
  image: string | null;
}

/** The store has exactly three categories. */
export const CATEGORIES: CategoryInfo[] = [
  {
    slug: "combo",
    label: "Combo",
    title: "Combo Collection",
    blurb: "Perfectly paired sets, styled head to toe.",
    image: comboImg,
  },
  {
    slug: "jeans",
    label: "Jeans",
    title: "Jeans Collection",
    blurb: "Flattering fits in rich, premium denim.",
    image: jeansImg,
  },
  {
    slug: "tops",
    label: "Tops",
    title: "Tops Collection",
    blurb: "Graceful tops for every mood and moment.",
    image: null,
  },
];

export function getCategory(slug: string): CategoryInfo | undefined {
  return CATEGORIES.find((c) => c.slug === slug);
}
