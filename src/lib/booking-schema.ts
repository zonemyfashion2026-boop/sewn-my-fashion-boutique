import { z } from "zod";

/** Details a customer gives before Book Now opens WhatsApp. */
export const bookingDetailsSchema = z.object({
  name: z.string().trim().max(80, "Name is too long").optional().default(""),
  phone: z
    .string()
    .trim()
    .min(1, "Please enter your contact number")
    .max(20, "Contact number is too long")
    .refine((v) => /^[+\d][\d\s-]*$/.test(v), "Use digits only, e.g. 98765 43210")
    .refine((v) => {
      const d = v.replace(/\D/g, "");
      return d.length >= 10 && d.length <= 13;
    }, "Please enter a valid 10-digit mobile number"),
  address: z
    .string()
    .trim()
    .min(10, "Please enter your full delivery address")
    .max(500, "Address is too long"),
});

export type BookingDetailsInput = z.input<typeof bookingDetailsSchema>;
