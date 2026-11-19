import { describe, expect, it } from "vitest";
import { buildOrderMessage, buildWhatsAppUrl, cartTotal, clampQuantity, validateCart, type CartItem } from "./order";
import type { Product } from "./types";

const jeans: CartItem = { productId: "p1", code: "JN001", name: "Premium Jeans", image: null, price: 999, size: "M", modelName: "Model A", modelNumber: "JM-01", quantity: 2 };
const top: CartItem = { productId: "p2", code: "TP001", name: "Premium Top", image: null, price: 599, size: "L", modelName: "Model B", modelNumber: "", quantity: 1 };

const product = (id: string, sizes: Product["sizes"], active = true): Product => ({
  id, code: id, name: id, description: "", price: 1, category: "jeans", modelName: "", modelNumber: "", modelDetails: "", images: [], sizes, featured: false, active, createdAt: "",
});

describe("order rules", () => {
  it("totals 2 × ₹999 + 1 × ₹599 as ₹2,597", () => {
    expect(cartTotal([jeans, top])).toBe(2597);
    expect(buildOrderMessage([jeans, top], "Zone My Fashion")).toContain("Total Amount: ₹2,597");
  });
  it("includes size, quantity and model in the message", () => {
    const msg = buildOrderMessage([jeans], "Zone My Fashion");
    expect(msg).toContain("Size: M");
    expect(msg).toContain("Quantity: 2");
    expect(msg).toContain("Model: Model A – JM-01");
  });
  it("builds a wa.me link with digits only and an encoded message", () => {
    expect(buildWhatsAppUrl("+91 98765 43210", "Hi & bye")).toBe("https://wa.me/919876543210?text=Hi%20%26%20bye");
    expect(buildWhatsAppUrl("", "x")).toBeNull();
  });
  it("never lets quantity exceed size stock", () => {
    expect(clampQuantity(9, 4)).toBe(4);
    expect(clampQuantity(3, 0)).toBe(0);
  });
  it("flags out-of-stock, over-stock and inactive lines", () => {
    const issues = validateCart([jeans, top], [product("p1", [{ size: "M", stock: 1 }]), product("p2", [{ size: "L", stock: 5 }], false)]);
    expect(issues.map((i) => i.message)).toEqual(["only 1 left in stock", "is no longer available"]);
    expect(validateCart([top], [product("p2", [{ size: "L", stock: 0 }])])[0]?.message).toBe("is out of stock");
  });
});
