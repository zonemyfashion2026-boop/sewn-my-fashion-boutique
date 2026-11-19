import type { SiteSettings } from "./types";

/**
 * Starting values shown until the owner saves real details from the admin panel.
 * Contact fields stay empty on purpose: the site hides or marks them "coming soon"
 * instead of showing invented numbers or addresses.
 */
export const DEFAULT_SETTINGS: SiteSettings = {
  brandName: "Zone My Fashion",
  tagline: "Your Style. Your Zone.",
  heroHeadline: "Style That Speaks. Fashion That Defines You.",
  heroDescription:
    "Discover your perfect style with Zone My Fashion. Explore exclusive Jeans, Tops, and Combo collections designed to make every outfit special.",
  whatsappNumber: "",
  phone: "",
  email: "",
  address: "",
  mapsUrl: "",
  mapsEmbedUrl: "",
  instagramUrl: "https://www.instagram.com/zonemyfashion_2266",
  facebookUrl: "",
  otherLinks: [],
  logoUrl: null,
  about: {
    companyName: "Zone My Fashion",
    intro:
      "Zone My Fashion is a women's clothing label devoted to pieces that feel as good as they look — thoughtfully chosen jeans, tops and coordinated combos for the modern woman.",
    story:
      "Our story began with a simple belief: every woman deserves a wardrobe that speaks for her. What started as a small, carefully curated collection has grown into a boutique known for its eye for detail, honest quality and warm, personal service.",
    mission:
      "To make premium, confident everyday fashion accessible — with fits that flatter, fabrics that last and a shopping experience that feels personal.",
    vision:
      "To become the go-to fashion zone for women who want to express their individuality with elegance and ease.",
    philosophy:
      "Style is personal. We pick each piece for its fit, finish and versatility, so you can mix, match and make every outfit your own.",
    images: [],
  },
};
