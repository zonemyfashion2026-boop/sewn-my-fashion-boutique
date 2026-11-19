import comboImg from "@/assets/category-combo.jpg";
import jeansImg from "@/assets/category-jeans.jpg";
import topsImg from "@/assets/category-tops.jpg";
import type { CategorySlug } from "./types";

export interface CategoryInfo {
  slug: CategorySlug;
  label: string;
  title: string;
  blurb: string;
  image: string;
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
    image: topsImg,
  },
];

export function getCategory(slug: string): CategoryInfo | undefined {
  return CATEGORIES.find((c) => c.slug === slug);
}
