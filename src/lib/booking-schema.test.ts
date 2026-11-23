import { describe, expect, it } from "vitest";
import { bookingDetailsSchema } from "./booking-schema";

describe("Book Now details", () => {
  it("requires a contact number and an address", () => {
    expect(bookingDetailsSchema.safeParse({ phone: "", address: "" }).success).toBe(false);
    expect(bookingDetailsSchema.safeParse({ phone: "9876543210", address: "" }).success).toBe(false);
    expect(bookingDetailsSchema.safeParse({ phone: "", address: "12 Gandhi Street, Chennai" }).success).toBe(false);
  });
  it("accepts a 10-digit mobile and a full address", () => {
    expect(bookingDetailsSchema.safeParse({ phone: "+91 98765 43210", address: "12 Gandhi Street, Chennai" }).success).toBe(true);
  });
  it("rejects a too-short number", () => {
    expect(bookingDetailsSchema.safeParse({ phone: "12345", address: "12 Gandhi Street, Chennai" }).success).toBe(false);
  });
});
