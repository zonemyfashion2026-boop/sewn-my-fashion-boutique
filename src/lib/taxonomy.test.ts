import { describe, expect, it } from "vitest";
import { CATEGORY_SLUGS, availableSizes, matchesSize, normalizeProduct, subcategoriesFor } from "./taxonomy";
import { productInputSchema } from "./product-schema";
import type { Product } from "./types";

const product: Product = { id: "old-top", code: "TP001", name: "Crop top", description: "", price: 599, category: "western-wear", subcategory: "tops", sizes: [{ size: "S", stock: 0 }, { size: "M", stock: 2 }], images: ["https://example.com/top.webp"], modelName: "", modelNumber: "", modelDetails: "", featured: false, active: true, createdAt: "2026-12-01" };

describe("shop taxonomy and size selection", () => {
  it("replaces the original three categories with the eight requested categories", () => {
    expect([...CATEGORY_SLUGS]).toEqual(["kurtha", "sarees", "western-wear", "jewellery", "footwear", "kids", "accessories", "stationery"]);
  });
  it("provides Jeans, Tops and Korean Wear under Western Wear", () => {
    expect(subcategoriesFor("western-wear").map((s) => s.slug)).toEqual(["jeans", "tops", "korean-wear"]);
  });
  it("provides Boys and Girls under Kids", () => {
    expect(subcategoriesFor("kids").map((s) => s.slug)).toEqual(["boys", "girls"]);
  });
  it("preserves existing jeans, tops and combo products under Western Wear", () => {
    for (const category of ["jeans", "tops", "combo"]) {
      const result = normalizeProduct({ ...product, category });
      expect(result.category).toBe("western-wear");
      expect(result.subcategory).toBe(category === "combo" ? "" : category);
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
  it("rejects Kids products without a Boys or Girls subsection", () => {
    expect(productInputSchema.safeParse({ ...product, category: "kids", subcategory: "" }).success).toBe(false);
    expect(productInputSchema.safeParse({ ...product, category: "kids", subcategory: "boys" }).success).toBe(true);
    expect(productInputSchema.safeParse({ ...product, category: "kids", subcategory: "girls" }).success).toBe(true);
  });
  it("rejects subsections placed under the wrong category", () => {
    expect(productInputSchema.safeParse({ ...product, category: "western-wear", subcategory: "boys" }).success).toBe(false);
    expect(productInputSchema.safeParse({ ...product, category: "sarees", subcategory: "tops" }).success).toBe(false);
    expect(productInputSchema.safeParse({ ...product, category: "western-wear", subcategory: "korean-wear" }).success).toBe(true);
  });
});