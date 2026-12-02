import { describe, expect, it } from "vitest";
import { BUNDLE_PLANS, CATEGORY_SLUGS, availableSizes, matchesSize, normalizeProduct, subcategoriesFor } from "./taxonomy";
import { productInputSchema } from "./product-schema";
import type { Product } from "./types";

const product: Product = { id: "old-top", code: "TP001", name: "Crop top", description: "", price: 599, category: "tops", subcategory: "western-tops", sizes: [{ size: "S", stock: 0 }, { size: "M", stock: 2 }], images: ["https://example.com/top.webp"], modelName: "", modelNumber: "", modelDetails: "", featured: false, active: true, createdAt: "2026-12-01" };

describe("shop taxonomy and size selection", () => {
  it("provides the requested collections including Offers and Inner Wears", () => {
    expect([...CATEGORY_SLUGS]).toEqual(["offers", "combo", "jeans", "tops", "traditional-wear", "footwear", "accessories", "kids", "inner-wear"]);
  });
  it("provides baggy and narrow jeans", () => {
    expect(subcategoriesFor("jeans").map((s) => s.slug)).toEqual(["baggy", "narrow"]);
  });
  it("provides all five Tops subsections including shirts", () => {
    expect(subcategoriesFor("tops").map((s) => s.slug)).toEqual(["korean-tops", "western-tops", "t-shirt", "cardigan", "shirts"]);
  });
  it("provides traditional wear subsections", () => {
    expect(subcategoriesFor("traditional-wear").map((s) => s.slug)).toEqual(["sarees", "kurtis", "two-piece", "three-piece"]);
  });
  it("provides footwear subsections", () => {
    expect(subcategoriesFor("footwear").map((s) => s.slug)).toEqual(["slippers", "shoes"]);
  });
  it("provides accessories subsections", () => {
    expect(subcategoriesFor("accessories").map((s) => s.slug)).toEqual(["jewellery", "bags", "watches", "makeup"]);
  });
  it("provides Boys and Girls under Kids", () => {
    expect(subcategoriesFor("kids").map((s) => s.slug)).toEqual(["boys", "girls"]);
  });
  it("preserves existing jeans, tops and combo products and codes", () => {
    for (const category of ["jeans", "tops", "combo"]) {
      const result = normalizeProduct({ ...product, category });
      expect(result.category).toBe(category);
      expect(result.code).toBe("TP001");
      expect(result.images).toEqual(product.images);
    }
  });
  it("requires an in-stock selected size before showing a product", () => {
    expect(matchesSize(product, "")).toBe(false);
    expect(matchesSize(product, "S")).toBe(false);
    expect(matchesSize(product, "M")).toBe(true);
    expect(matchesSize({ ...product, booked: true }, "M")).toBe(false);
    expect(availableSizes([product, { ...product, booked: true, sizes: [{ size: "L", stock: 3 }] }])).toEqual(["M"]);
  });
  it("preserves unclassified legacy products while accepting Kids subsections", () => {
    expect(productInputSchema.safeParse({ ...product, category: "kids", subcategory: "" }).success).toBe(true);
    expect(productInputSchema.safeParse({ ...product, category: "kids", subcategory: "boys" }).success).toBe(true);
    expect(productInputSchema.safeParse({ ...product, category: "kids", subcategory: "girls" }).success).toBe(true);
  });
  it("rejects subsections placed under the wrong category", () => {
    expect(productInputSchema.safeParse({ ...product, category: "tops", subcategory: "boys" }).success).toBe(false);
    expect(productInputSchema.safeParse({ ...product, category: "traditional-wear", subcategory: "shirts" }).success).toBe(false);
    expect(productInputSchema.safeParse({ ...product, category: "tops", subcategory: "korean-tops" }).success).toBe(true);
  });
  it.each([
    ["western-wear", "jeans", "jeans", ""],
    ["western-wear", "korean-wear", "tops", "korean-tops"],
    ["kurtha", "", "traditional-wear", "kurtis"],
    ["sarees", "", "traditional-wear", "sarees"],
    ["jewellery", "", "accessories", "jewellery"],
    ["stationery", "", "accessories", ""],
  ])("keeps legacy %s products accessible", (category, sub, expectedCategory, expectedSub) => {
    const result = normalizeProduct({ ...product, category, subcategory: sub });
    expect(result).toEqual({ ...product, category: expectedCategory, subcategory: expectedSub });
    expect(normalizeProduct(result)).toEqual(result);
    expect(productInputSchema.safeParse(result).success).toBe(true);
  });
  it.each([
    ["combo-599", 599, "1 narrow jean + 3 tops"],
    ["combo-799", 799, "1 baggy jean + 3 tops"],
    ["combo-999", 999, "14+1 tops"],
    ["combo-750", 750, "2 narrow jeans + 3 tops"],
    ["combo-1111", 1111, "2 baggy jeans + 3 tops"],
    ["combo-1999", 1999, "2 baggy jeans + 1 narrow jean + 10 tops"],
    ["diwali", 999, "14+1 tops with a free gift"],
    ["christmas", 1999, "2 baggy jeans + 2 narrow jeans + 10 tops + 1 free saree"],
  ])("sets the requested price and contents for %s", (slug, price, contents) => {
    expect(BUNDLE_PLANS.find((p) => p.slug === slug)).toMatchObject({ price, contents });
  });
});