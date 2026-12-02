import type { CategorySlug, Product } from "./types";

/** GitHub repository that holds product photos and the store data files. */
export const STORE_REPO = { owner: "zonemyfashion2026-boop", repo: "Store-inages" } as const;

export const PRODUCTS_FILE = "data/products.json";
export const SETTINGS_FILE = "data/settings.json";

const CODE_PREFIX: Record<CategorySlug, string> = { offers: "OF", combo: "CB", jeans: "JN", tops: "TP", "traditional-wear": "TR", footwear: "FW", kids: "KD", accessories: "AC", "inner-wear": "IW" };

/** Lower-case, URL-safe file name with the given extension, e.g. "My Top (1).PNG" → "my-top-1.webp". */
export function cleanFileName(name: string, ext = "webp"): string {
  const base = name.replace(/\.[^.]+$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
  return `${base || "image"}.${ext}`;
}

export function productImagePath(timestamp: number, fileName: string): string {
  return `products/${timestamp}-${fileName}`;
}

export function rawFileUrl(branch: string, path: string, repo: { owner: string; repo: string } = STORE_REPO): string {
  return `https://raw.githubusercontent.com/${repo.owner}/${repo.repo}/${branch}/${path}`;
}

/** Path inside the repo for a raw URL of this repo, or null when the URL points elsewhere. */
export function repoPathFromUrl(url: string, repo: { owner: string; repo: string } = STORE_REPO): string | null {
  const prefix = `https://raw.githubusercontent.com/${repo.owner}/${repo.repo}/`;
  if (!url.startsWith(prefix)) return null;
  const rest = url.slice(prefix.length);
  const slash = rest.indexOf("/");
  return slash > 0 ? rest.slice(slash + 1) : null;
}

/** Next product code in a category: JN001, JN002, … continuing after the highest existing number. */
export function nextProductCode(existing: Pick<Product, "code" | "category">[], category: CategorySlug): string {
  const prefix = CODE_PREFIX[category];
  const max = existing
    .filter((p) => p.code.startsWith(prefix))
    .reduce((m, p) => Math.max(m, Number.parseInt(p.code.slice(prefix.length), 10) || 0), 0);
  return `${prefix}${String(max + 1).padStart(3, "0")}`;
}

/** A product counts as low stock when 1–3 pieces are left across all sizes. */
export function stockLevel(product: Pick<Product, "sizes">): "out" | "low" | "ok" {
  const total = product.sizes.reduce((s, x) => s + x.stock, 0);
  if (total <= 0) return "out";
  if (total <= 3) return "low";
  return "ok";
}
