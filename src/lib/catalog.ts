import { queryOptions } from "@tanstack/react-query";
import { DEFAULT_SETTINGS } from "./settings-defaults";
import type { CategorySlug, Product, SiteSettings } from "./types";

/**
 * Store data access. Every page reads products and settings through these queries.
 * The store database is not linked yet, so the catalogue is empty and settings fall
 * back to their defaults; linking the database only changes the two loaders below.
 */
export const STORE_DATABASE_CONNECTED = false;

async function loadProducts(): Promise<Product[]> {
  return [];
}

async function loadSettings(): Promise<SiteSettings> {
  return DEFAULT_SETTINGS;
}

export const productsQuery = queryOptions({
  queryKey: ["products"],
  queryFn: loadProducts,
  staleTime: 30_000,
});

export const settingsQuery = queryOptions({
  queryKey: ["settings"],
  queryFn: loadSettings,
  staleTime: 60_000,
});

export const productQuery = (id: string) =>
  queryOptions({
    queryKey: ["products", id],
    queryFn: async () => (await loadProducts()).find((p) => p.id === id && p.active) ?? null,
    staleTime: 30_000,
  });

export function activeProducts(products: Product[]) {
  return products.filter((p) => p.active);
}

export function productsIn(products: Product[], category: CategorySlug) {
  return activeProducts(products).filter((p) => p.category === category);
}

export function featuredProducts(products: Product[], limit = 8) {
  const active = activeProducts(products);
  const featured = active.filter((p) => p.featured);
  const list = featured.length ? featured : active;
  return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, limit);
}

export function totalStock(product: Product) {
  return product.sizes.reduce((s, x) => s + x.stock, 0);
}
