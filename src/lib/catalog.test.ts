import { describe, expect, it, vi } from "vitest";
import type { Product } from "./types";

vi.mock("./store.functions", () => ({
  getAdminProducts: vi.fn(), getAdminStatus: vi.fn(), getStoreProducts: vi.fn(), getStoreSettings: vi.fn(),
}));

import { latestProducts } from "./catalog";

function product(id: string, createdAt: string, overrides: Partial<Product> = {}): Product {
  return { id, createdAt, code: id, name: id, description: "", price: 599, category: "tops", modelName: "", modelNumber: "", modelDetails: "", images: [], sizes: [{ size: "M", stock: 2 }], featured: false, active: true, ...overrides };
}

describe("homepage latest products", () => {
  it("shows exactly the four most recently added products, not featured products first", () => {
    const products = [1, 4, 2, 5, 3].map((day) => product(String(day), `2026-12-0${day}T10:00:00Z`, { featured: day === 1 }));
    expect(latestProducts(products).map((p) => p.id)).toEqual(["5", "4", "3", "2"]);
    expect(products.map((p) => p.id)).toEqual(["1", "4", "2", "5", "3"]);
  });
  it("never displays booked or inactive products", () => {
    expect(latestProducts([
      product("booked", "2026-12-03", { booked: true }),
      product("inactive", "2026-12-02", { active: false }),
      product("available", "2026-12-01"),
    ]).map((p) => p.id)).toEqual(["available"]);
  });
});