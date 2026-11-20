import { z } from "zod";

export const sizeSchema = z.object({
  size: z.string().trim().min(1).max(20),
  stock: z.number().int().min(0).max(100000),
});

export const productInputSchema = z.object({
  id: z.string().max(64).optional(),
  name: z.string().trim().min(1, "Product name is required").max(120),
  description: z.string().trim().max(4000).default(""),
  price: z.number().positive("Price must be more than 0").max(10_000_000),
  category: z.enum(["combo", "jeans", "tops"]),
  modelName: z.string().trim().max(120).default(""),
  modelNumber: z.string().trim().max(60).default(""),
  modelDetails: z.string().trim().max(2000).default(""),
  images: z.array(z.string().url().startsWith("https://")).min(1, "Add at least one photo").max(10),
  sizes: z.array(sizeSchema).min(1, "Add at least one size").max(30),
  featured: z.boolean().default(false),
  active: z.boolean().default(true),
});

export type ProductInput = z.infer<typeof productInputSchema>;

const text = (max: number) => z.string().trim().max(max).default("");

export const settingsInputSchema = z.object({
  brandName: z.string().trim().min(1).max(80),
  tagline: text(120),
  heroHeadline: z.string().trim().min(1).max(160),
  heroDescription: text(500),
  whatsappNumber: text(30),
  phone: text(30),
  email: text(120),
  address: text(400),
  mapsUrl: text(600),
  mapsEmbedUrl: text(1200),
  instagramUrl: text(300),
  facebookUrl: text(300),
  about: z.object({
    companyName: text(120),
    intro: text(2000),
    story: text(4000),
    mission: text(2000),
    vision: text(2000),
    philosophy: text(2000),
  }),
});

export type SettingsInput = z.infer<typeof settingsInputSchema>;
