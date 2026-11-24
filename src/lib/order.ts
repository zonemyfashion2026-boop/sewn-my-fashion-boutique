import { formatINR } from "./format";
import type { Product } from "./types";

export interface CartItem {
  productId: string;
  code: string;
  name: string;
  image: string | null;
  price: number;
  size: string;
  modelName: string;
  modelNumber: string;
  quantity: number;
}

export function cartKey(productId: string, size: string) {
  return `${productId}::${size}`;
}

/** Keeps a requested quantity between 1 and the stock available for that size. */
export function clampQuantity(requested: number, stock: number): number {
  if (stock <= 0) return 0;
  if (!Number.isFinite(requested)) return 1;
  return Math.min(Math.max(1, Math.floor(requested)), stock);
}

export function cartTotal(items: CartItem[]): number {
  return items.reduce((sum, i) => sum + i.price * i.quantity, 0);
}

export function cartCount(items: CartItem[]): number {
  return items.reduce((sum, i) => sum + i.quantity, 0);
}

export function stockFor(product: Product, size: string): number {
  return product.sizes.find((s) => s.size === size)?.stock ?? 0;
}

export interface CartIssue {
  key: string;
  name: string;
  size: string;
  message: string;
}

/** Checks every cart line against the latest product data before an order is sent. */
export function validateCart(items: CartItem[], products: Product[]): CartIssue[] {
  const issues: CartIssue[] = [];
  const byId = new Map(products.map((p) => [p.id, p]));
  for (const item of items) {
    const key = cartKey(item.productId, item.size);
    const product = byId.get(item.productId);
    if (!product || !product.active || product.booked) {
      issues.push({ key, name: item.name, size: item.size, message: "is no longer available" });
      continue;
    }
    if (!product.sizes.some((s) => s.size === item.size)) {
      issues.push({ key, name: item.name, size: item.size, message: "size is no longer offered" });
      continue;
    }
    const stock = stockFor(product, item.size);
    if (stock <= 0) {
      issues.push({ key, name: item.name, size: item.size, message: "is out of stock" });
    } else if (item.quantity > stock) {
      issues.push({
        key,
        name: item.name,
        size: item.size,
        message: `only ${stock} left in stock`,
      });
    }
  }
  return issues;
}

function modelLine(item: Pick<CartItem, "modelName" | "modelNumber">): string | null {
  const parts = [item.modelName, item.modelNumber].filter((p) => p && p.trim());
  return parts.length ? parts.join(" – ") : null;
}

export function buildOrderMessage(items: CartItem[], brandName: string): string {
  const lines: string[] = [
    `Hello ${brandName}!`,
    "",
    "I would like to place an order.",
    "",
    "ORDER DETAILS:",
    "",
  ];
  for (const item of items) {
    lines.push(`Product: ${item.name}`);
    lines.push(`Product ID: ${item.code}`);
    const model = modelLine(item);
    if (model) lines.push(`Model: ${model}`);
    lines.push(`Size: ${item.size}`);
    lines.push(`Quantity: ${item.quantity}`);
    lines.push(`Price: ${formatINR(item.price)}`);
    lines.push("");
  }
  lines.push(`Total Amount: ${formatINR(cartTotal(items))}`);
  lines.push("");
  lines.push("Please confirm availability and delivery details.");
  lines.push("");
  lines.push("Thank you!");
  return lines.join("\n");
}

export function buildEnquiryMessage(brandName: string): string {
  return `Hello ${brandName}! I would like to know more about your collection.`;
}

export interface BookingDetails {
  name?: string;
  phone: string;
  address: string;
  pincode?: string;
  landmark?: string;
  size?: string | null;
}

/**
 * The Book Now message sent to the store's WhatsApp, e.g.
 * "Hello, I'm interested in Blue Jeans, Model No: JM-01. I would like to book/order this product."
 * followed by the customer's contact number and delivery address when given.
 */
export function buildBookingMessage(
  product: { name: string; modelNumber: string; code: string; price?: number },
  details?: BookingDetails,
): string {
  const model = product.modelNumber.trim() || product.code;
  const intro = `Hello, I'm interested in ${product.name}, Model No: ${model}. I would like to book/order this product.`;
  if (!details) return intro;
  const lines = [intro, "", "BOOKING DETAILS:"];
  lines.push(`Product: ${product.name}`);
  lines.push(`Product ID: ${product.code}`);
  if (details.size) lines.push(`Size: ${details.size}`);
  if (typeof product.price === "number") lines.push(`Price: ${formatINR(product.price)}`);
  if (details.name?.trim()) lines.push(`Name: ${details.name.trim()}`);
  lines.push(`Contact number: ${details.phone.trim()}`);
  lines.push(`Delivery address: ${details.address.trim()}`);
  if (details.landmark?.trim()) lines.push(`Landmark: ${details.landmark.trim()}`);
  if (details.pincode?.trim()) lines.push(`PIN code: ${details.pincode.trim()}`);
  return lines.join("\n");
}

/**
 * Digits only, as WhatsApp click-to-chat expects (country code, no + or spaces).
 * A 10-digit Indian mobile number (with or without a leading 0) gets the 91 country code.
 */
export function normalizeWhatsAppNumber(raw: string): string {
  let digits = raw.replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  if (digits.length === 10 && /^[6-9]/.test(digits)) digits = `91${digits}`;
  return digits;
}

export function buildWhatsAppUrl(number: string, message: string): string | null {
  const digits = normalizeWhatsAppNumber(number);
  if (digits.length < 8) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
