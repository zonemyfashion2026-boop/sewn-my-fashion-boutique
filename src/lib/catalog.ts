import { queryOptions } from "@tanstack/react-query";
import { getAdminProducts, getAdminStatus, getStoreProducts, getStoreSettings } from "./store.functions";
import type { CategorySlug, Product, SiteSettings } from "./types";
import { normalizeProduct } from "./taxonomy";

/**
 * Store data access. Products and settings live as JSON files in the store's GitHub
 * repository and are read through server functions. The browser keeps a copy of the
 * last product list in localStorage so the shop still shows products if a reload fails.
 */
const PRODUCTS_CACHE_KEY = "zmf-products-v1";

function readCachedProducts(): Product[] | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(PRODUCTS_CACHE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return Array.isArray(parsed) ? (parsed as Product[]).map(normalizeProduct) : null;
  } catch {
    return null;
  }
}

function writeCachedProducts(products: Product[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PRODUCTS_CACHE_KEY, JSON.stringify(products));
  } catch {
    // storage full or blocked — the live list still works
  }
}

async function loadProducts(): Promise<Product[]> {
  try {
    const { products, error } = await getStoreProducts();
    if (error) {
      const cached = readCachedProducts();
      if (cached) return cached;
    } else {
      writeCachedProducts(products);
    }
    return products;
  } catch (e) {
    const cached = readCachedProducts();
    if (cached) return cached;
    throw e;
  }
}

async function loadSettings(): Promise<SiteSettings> {
  return getStoreSettings();
}

export const productsQuery = queryOptions({
  queryKey: ["products"],
  queryFn: loadProducts,
  staleTime: 20_000,
});

export const settingsQuery = queryOptions({
  queryKey: ["settings"],
  queryFn: loadSettings,
  staleTime: 60_000,
});

export const productQuery = (id: string) =>
  queryOptions({
    queryKey: ["products", id],
    queryFn: async () => (await loadProducts()).find((p) => p.id === id && isAvailable(p)) ?? null,
    staleTime: 20_000,
  });

export const adminStatusQuery = queryOptions({
  queryKey: ["admin", "status"],
  queryFn: () => getAdminStatus(),
  staleTime: 0,
});

export const adminProductsQuery = queryOptions({
  queryKey: ["admin", "products"],
  queryFn: () => getAdminProducts(),
  staleTime: 0,
});

/** A product customers can see and buy: switched on in the admin panel and not booked. */
export function isAvailable(p: Product) {
  return p.active && !p.booked;
}

export function activeProducts(products: Product[]) {
  return products.filter(isAvailable);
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

/** Newest available additions, regardless of the admin's featured selection. */
export function latestProducts(products: Product[], limit = 4) {
  return [...activeProducts(products)].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, limit);
}

export function totalStock(product: Product) {
  return product.sizes.reduce((s, x) => s + x.stock, 0);
}
