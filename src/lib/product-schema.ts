import { z } from "zod";
import { CATEGORY_SLUGS, SUBCATEGORY_SLUGS, subcategoriesFor } from "./taxonomy";

export const sizeSchema = z.object({
  size: z.string().trim().min(1).max(20),
  stock: z.number().int().min(0).max(100000),
});

export const productInputSchema = z.object({
  id: z.string().max(64).optional(),
  name: z.string().trim().min(1, "Product name is required").max(120),
  description: z.string().trim().max(4000).default(""),
  price: z.number().positive("Price must be more than 0").max(10_000_000),
  category: z.enum(CATEGORY_SLUGS),
  subcategory: z.enum(["", ...SUBCATEGORY_SLUGS]).default(""),
  modelName: z.string().trim().max(120).default(""),
  modelNumber: z.string().trim().max(60).default(""),
  modelDetails: z.string().trim().max(2000).default(""),
  images: z.array(z.string().url().startsWith("https://")).min(1, "Add at least one photo").max(10),
  sizes: z.array(sizeSchema).min(1, "Add at least one size").max(30),
  featured: z.boolean().default(false),
  active: z.boolean().default(true),
}).superRefine((data, ctx) => {
  const options = subcategoriesFor(data.category);
  if (options.length && !options.some((s) => s.slug === data.subcategory) && !(data.category === "western-wear" && !data.subcategory)) ctx.addIssue({ code: "custom", path: ["subcategory"], message: "Choose a subsection for this category" });
  if (!options.length && data.subcategory) ctx.addIssue({ code: "custom", path: ["subcategory"], message: "This category has no subsections" });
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
  logoUrl: z.string().url().startsWith("https://").nullable().default(null),
  otherLinks: z
    .array(z.object({ label: z.string().trim().min(1).max(40), url: z.string().trim().url().max(300) }))
    .max(10)
    .default([]),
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

export const imageUploadSchema = z.object({
  fileName: z.string().trim().min(1).max(200),
  /** Base64 file content without the data: prefix. ~4 MB limit after compression. */
  base64: z.string().min(1).max(6_000_000),
  folder: z.enum(["products", "branding"]).default("products"),
  extension: z.enum(["webp", "jpg", "png"]).default("webp"),
});

export const stockUpdateSchema = z.object({
  id: z.string().min(1).max(64),
  sizes: z.array(sizeSchema).min(1).max(30),
});
