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

/** The Book Now enquiry, e.g. "Hello, I'm interested in Blue Jeans, Model No: JM-01. I would like to book/order this product." */
export function buildBookingMessage(product: { name: string; modelNumber: string; code: string }): string {
  const model = product.modelNumber.trim() || product.code;
  return `Hello, I'm interested in ${product.name}, Model No: ${model}. I would like to book/order this product.`;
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
