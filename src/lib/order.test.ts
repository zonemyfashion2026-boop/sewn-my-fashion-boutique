import { describe, expect, it } from "vitest";
import { buildBookingMessage, buildOrderMessage, buildWhatsAppUrl, cartTotal, clampQuantity, validateCart, type CartItem } from "./order";
import type { Product } from "./types";

const jeans: CartItem = { productId: "p1", code: "JN001", name: "Premium Jeans", image: null, price: 999, size: "M", modelName: "Model A", modelNumber: "JM-01", quantity: 2 };
const top: CartItem = { productId: "p2", code: "TP001", name: "Premium Top", image: null, price: 599, size: "L", modelName: "Model B", modelNumber: "", quantity: 1 };

const product = (id: string, sizes: Product["sizes"], active = true): Product => ({
  id, code: id, name: id, description: "", price: 1, category: "western-wear", subcategory: "jeans", modelName: "", modelNumber: "", modelDetails: "", images: [], sizes, featured: false, active, createdAt: "",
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
  it("Book Now message carries the product name and model number", () => {
    expect(buildBookingMessage({ name: "Premium Jeans", modelNumber: "JM-01", code: "JN001" })).toBe(
      "Hello, I'm interested in Premium Jeans, Model No: JM-01. I would like to book/order this product.",
    );
    expect(buildBookingMessage({ name: "Premium Top", modelNumber: "", code: "TP001" })).toContain("Model No: TP001.");
  });
  it("Book Now message includes the customer's contact number and address", () => {
    const msg = buildBookingMessage(
      { name: "Premium Jeans", modelNumber: "JM-01", code: "JN001", price: 999 },
      { name: "Priya", phone: "98765 43210", address: "12 Gandhi Street, Chennai", pincode: "600001", landmark: "Near Murugan Temple", size: "M" },
    );
    expect(msg).toContain("Contact number: 98765 43210");
    expect(msg).toContain("Delivery address: 12 Gandhi Street, Chennai");
    expect(msg).toContain("Landmark: Near Murugan Temple");
    expect(msg).toContain("PIN code: 600001");
    expect(msg).toContain("Size: M");
    expect(msg).toContain("Price: ₹999");
  });
  it("sends Book Now to WhatsApp number 9600988123 with the India code", () => {
    expect(buildWhatsAppUrl("9600988123", "Hi")).toBe("https://wa.me/919600988123?text=Hi");
    expect(buildWhatsAppUrl("919600988123", "Hi")).toBe("https://wa.me/919600988123?text=Hi");
  });
  it("treats a booked product as no longer available in the cart", () => {
    const booked = { ...product("p1", [{ size: "M", stock: 5 }]), booked: true };
    expect(validateCart([jeans], [booked])[0]?.message).toBe("is no longer available");
  });
});
