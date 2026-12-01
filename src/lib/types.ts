export type CategorySlug = "kurtha" | "sarees" | "western-wear" | "jewellery" | "footwear" | "kids" | "accessories" | "stationery";
export type SubcategorySlug = "jeans" | "tops" | "korean-wear" | "boys" | "girls";

export interface ProductSize {
  size: string;
  stock: number;
}

export interface Product {
  id: string;
  /** Human-readable product code, e.g. JN001 */
  code: string;
  name: string;
  description: string;
  price: number;
  category: CategorySlug;
  subcategory?: SubcategorySlug | "";
  modelName: string;
  modelNumber: string;
  modelDetails: string;
  images: string[];
  sizes: ProductSize[];
  featured: boolean;
  active: boolean;
  /** Set the moment a customer taps Book Now; booked products are hidden from the shop. */
  booked?: boolean;
  bookedAt?: string | null;
  createdAt: string;
}

export interface SocialLink {
  label: string;
  url: string;
}

export interface AboutContent {
  companyName: string;
  intro: string;
  story: string;
  mission: string;
  vision: string;
  philosophy: string;
  images: string[];
}

export interface SiteSettings {
  brandName: string;
  tagline: string;
  heroHeadline: string;
  heroDescription: string;
  whatsappNumber: string;
  phone: string;
  email: string;
  address: string;
  mapsUrl: string;
  mapsEmbedUrl: string;
  instagramUrl: string;
  facebookUrl: string;
  otherLinks: SocialLink[];
  logoUrl: string | null;
  about: AboutContent;
}
