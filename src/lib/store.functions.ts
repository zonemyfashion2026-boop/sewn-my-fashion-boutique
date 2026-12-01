import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { createAdminToken, getAdminSession, isAdmin, passwordMatches, requireAdmin } from "./admin-auth.server";
import { deleteFile, getBranch, githubConfigured, readJson, repoRef, updateJson, uploadFile } from "./github.server";
import { imageUploadSchema, productInputSchema, settingsInputSchema, stockUpdateSchema } from "./product-schema";
import {
  PRODUCTS_FILE,
  SETTINGS_FILE,
  cleanFileName,
  nextProductCode,
  productImagePath,
  rawFileUrl,
  repoPathFromUrl,
} from "./product-utils";
import { DEFAULT_SETTINGS } from "./settings-defaults";
import type { Product, SiteSettings } from "./types";
import { normalizeProduct } from "./taxonomy";

/* ---------------- shared reads (short in-memory cache per server instance) ---------------- */

let productCache: { at: number; data: Product[] } | null = null;
const CACHE_MS = 10_000;

async function readProducts(fresh = false): Promise<Product[]> {
  if (!fresh && productCache && Date.now() - productCache.at < CACHE_MS) return productCache.data;
  const data = ((await readJson<Product[]>(PRODUCTS_FILE)) ?? []).map(normalizeProduct);
  productCache = { at: Date.now(), data };
  return data;
}

function mergeSettings(saved: Partial<SiteSettings> | null): SiteSettings {
  if (!saved) return DEFAULT_SETTINGS;
  return {
    ...DEFAULT_SETTINGS,
    ...saved,
    whatsappNumber: saved.whatsappNumber?.trim() || DEFAULT_SETTINGS.whatsappNumber,
    about: { ...DEFAULT_SETTINGS.about, ...(saved.about ?? {}) },
  };
}

/* ---------------- public ---------------- */

export const getStoreProducts = createServerFn({ method: "GET" }).handler(async () => {
  try {
    const all = await readProducts();
    return { products: all.filter((p) => p.active && !p.booked), error: null as string | null };
  } catch (e) {
    console.error("getStoreProducts failed", e);
    return { products: [] as Product[], error: "The collection couldn't be loaded right now." };
  }
});

/**
 * Book Now: hides the product from the shop straight away (the owner chose "hide on tap").
 * The owner can make it available again from the admin product list.
 */
export const bookProduct = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ id: z.string().min(1).max(64) }).parse(d))
  .handler(async ({ data }) => {
    try {
      const current = (await readProducts(true)).find((p) => p.id === data.id);
      if (!current || !current.active || current.booked) return { ok: false, alreadyBooked: true };
      let changed = false;
      const next = await updateJson<Product[]>(
        PRODUCTS_FILE,
        [],
        (list) =>
          list.map((p) => {
            if (p.id !== data.id || !p.active || p.booked) return p;
            changed = true;
            return { ...p, booked: true, bookedAt: new Date().toISOString() };
          }),
        `Book product ${current.code}`,
      );
      productCache = { at: Date.now(), data: next.map(normalizeProduct) };
      return { ok: changed, alreadyBooked: !changed };
    } catch (e) {
      console.error("bookProduct failed", e);
      return { ok: false, alreadyBooked: false };
    }
  });

let settingsCache: { at: number; data: SiteSettings } | null = null;

export const getStoreSettings = createServerFn({ method: "GET" }).handler(async () => {
  try {
    if (settingsCache && Date.now() - settingsCache.at < 30_000) return settingsCache.data;
    const data = mergeSettings(await readJson<Partial<SiteSettings>>(SETTINGS_FILE));
    settingsCache = { at: Date.now(), data };
    return data;
  } catch (e) {
    console.error("getStoreSettings failed", e);
    return DEFAULT_SETTINGS;
  }
});

/* ---------------- admin session ---------------- */

export const getAdminStatus = createServerFn({ method: "GET" }).handler(async () => {
  return { admin: await isAdmin(), githubReady: githubConfigured() };
});

export const adminLogin = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ password: z.string().min(1).max(200) }).parse(d))
  .handler(async ({ data }) => {
    const expected = process.env["ADMIN_PASSWORD"];
    if (!expected) return { ok: false, error: "Admin password is not configured on the server.", token: null };
    if (!(await passwordMatches(data.password, expected))) {
      await new Promise((r) => setTimeout(r, 600));
      return { ok: false, error: "Incorrect password.", token: null };
    }
    try {
      const session = await getAdminSession();
      await session.update({ admin: true });
    } catch (e) {
      console.error("admin cookie not set", e);
    }
    return { ok: true, error: null, token: await createAdminToken() };
  });

export const adminLogout = createServerFn({ method: "POST" }).handler(async () => {
  try {
    const session = await getAdminSession();
    await session.clear();
  } catch {
    // cookie may be blocked; the browser token is cleared client-side
  }
  return { ok: true };
});

/* ---------------- admin data ---------------- */

export const getAdminProducts = createServerFn({ method: "GET" }).handler(async () => {
  await requireAdmin();
  return readProducts(true);
});

export const uploadImage = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => imageUploadSchema.parse(d))
  .handler(async ({ data }) => {
    await requireAdmin();
    const ts = Date.now();
    const name = cleanFileName(data.fileName, data.extension);
    const path = data.folder === "products" ? productImagePath(ts, name) : `branding/${ts}-${name}`;
    const { branch } = await uploadFile(path, data.base64, `Upload ${path}`);
    return { url: rawFileUrl(branch, path, repoRef()) };
  });

async function deleteRepoImages(urls: string[]) {
  for (const url of urls) {
    const path = repoPathFromUrl(url, repoRef());
    if (!path) continue;
    try {
      await deleteFile(path, `Delete ${path}`);
    } catch (e) {
      console.error("image delete failed", path, e);
    }
  }
}

export const deleteImage = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ url: z.string().url() }).parse(d))
  .handler(async ({ data }) => {
    await requireAdmin();
    await deleteRepoImages([data.url]);
    return { ok: true };
  });

export const saveProduct = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => productInputSchema.parse(d))
  .handler(async ({ data }) => {
    await requireAdmin();
    let removed: string[] = [];
    let saved: Product | null = null;
    const next = await updateJson<Product[]>(
      PRODUCTS_FILE,
      [],
      (list) => {
        const existing = data.id ? list.find((p) => p.id === data.id) : undefined;
        if (data.id && !existing) throw new Error("This product no longer exists.");
        const { id: _id, ...fields } = data;
        const product: Product = existing
          ? { ...existing, ...fields }
          : { ...fields, id: crypto.randomUUID(), code: nextProductCode(list, data.category), createdAt: new Date().toISOString() };
        removed = existing ? existing.images.filter((u) => !product.images.includes(u)) : [];
        saved = product;
        return existing ? list.map((p) => (p.id === product.id ? product : p)) : [product, ...list];
      },
      data.id ? `Update product ${data.name}` : `Add product ${data.name}`,
    );
    productCache = { at: Date.now(), data: next.map(normalizeProduct) };
    await deleteRepoImages(removed);
    return saved as unknown as Product;
  });

export const updateStock = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => stockUpdateSchema.parse(d))
  .handler(async ({ data }) => {
    await requireAdmin();
    const next = await updateJson<Product[]>(
      PRODUCTS_FILE,
      [],
      (list) => {
        if (!list.some((p) => p.id === data.id)) throw new Error("This product no longer exists.");
        return list.map((p) => (p.id === data.id ? { ...p, sizes: data.sizes } : p));
      },
      `Update stock`,
    );
    productCache = { at: Date.now(), data: next.map(normalizeProduct) };
    return { ok: true };
  });

export const setProductBooked = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ id: z.string().min(1).max(64), booked: z.boolean() }).parse(d))
  .handler(async ({ data }) => {
    await requireAdmin();
    const next = await updateJson<Product[]>(
      PRODUCTS_FILE,
      [],
      (list) => {
        if (!list.some((p) => p.id === data.id)) throw new Error("This product no longer exists.");
        return list.map((p) =>
          p.id === data.id ? { ...p, booked: data.booked, bookedAt: data.booked ? new Date().toISOString() : null } : p,
        );
      },
      data.booked ? "Mark product booked" : "Make product available again",
    );
    productCache = { at: Date.now(), data: next.map(normalizeProduct) };
    return { ok: true };
  });

export const deleteProduct = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ id: z.string().min(1).max(64) }).parse(d))
  .handler(async ({ data }) => {
    await requireAdmin();
    let images: string[] = [];
    const next = await updateJson<Product[]>(
      PRODUCTS_FILE,
      [],
      (list) => {
        images = list.find((p) => p.id === data.id)?.images ?? [];
        return list.filter((p) => p.id !== data.id);
      },
      `Delete product`,
    );
    productCache = { at: Date.now(), data: next.map(normalizeProduct) };
    await deleteRepoImages(images);
    return { ok: true };
  });

export const saveSettings = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => settingsInputSchema.parse(d))
  .handler(async ({ data }) => {
    await requireAdmin();
    const saved = await updateJson<Partial<SiteSettings>>(
      SETTINGS_FILE,
      {},
      (current) => ({ ...current, ...data, about: { ...DEFAULT_SETTINGS.about, ...(current.about ?? {}), ...data.about } }),
      "Update website settings",
    );
    settingsCache = { at: Date.now(), data: mergeSettings(saved) };
    return settingsCache.data;
  });

export const getGithubBranch = createServerFn({ method: "GET" }).handler(async () => {
  await requireAdmin();
  return { branch: await getBranch(), ...repoRef() };
});
