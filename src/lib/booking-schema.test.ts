import { describe, expect, it } from "vitest";
import { bookingDetailsSchema } from "./booking-schema";

const ok = { phone: "+91 98765 43210", address: "12 Gandhi Street, Chennai", pincode: "600001" };

describe("Book Now details", () => {
  it("requires a contact number and an address", () => {
    expect(bookingDetailsSchema.safeParse({ ...ok, phone: "", address: "" }).success).toBe(false);
    expect(bookingDetailsSchema.safeParse({ ...ok, address: "" }).success).toBe(false);
    expect(bookingDetailsSchema.safeParse({ ...ok, phone: "" }).success).toBe(false);
  });
  it("accepts a 10-digit mobile, a full address and a PIN code", () => {
    expect(bookingDetailsSchema.safeParse(ok).success).toBe(true);
  });
  it("rejects a too-short number", () => {
    expect(bookingDetailsSchema.safeParse({ ...ok, phone: "12345" }).success).toBe(false);
  });
  it("requires a 6-digit PIN code", () => {
    expect(bookingDetailsSchema.safeParse({ ...ok, pincode: "" }).success).toBe(false);
    expect(bookingDetailsSchema.safeParse({ ...ok, pincode: "6000" }).success).toBe(false);
    expect(bookingDetailsSchema.safeParse({ ...ok, pincode: "600 001" }).success).toBe(true);
  });
  it("landmark is optional", () => {
    expect(bookingDetailsSchema.safeParse({ ...ok, landmark: "" }).success).toBe(true);
    expect(bookingDetailsSchema.safeParse({ ...ok, landmark: "Near Murugan Temple" }).success).toBe(true);
  });
});
