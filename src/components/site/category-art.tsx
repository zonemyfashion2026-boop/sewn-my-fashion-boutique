import monogram from "@/assets/monogram.jpg";
import { Baby, Footprints, Gem, Gift, Layers, Ribbon, Shirt, Sparkles, Tag, type LucideIcon } from "lucide-react";
import type { CategoryInfo } from "@/lib/categories";
import type { CategorySlug } from "@/lib/types";
import { cn } from "@/lib/utils";

const EMBLEMS: Record<CategorySlug, LucideIcon> = { offers: Gift, combo: Layers, jeans: Tag, tops: Shirt, "traditional-wear": Sparkles, footwear: Footprints, accessories: Gem, kids: Baby, "inner-wear": Ribbon };

/** Collection emblem paired with the existing brand monogram. */
export function CategoryArt({ category, className, alt = "" }: { category: CategoryInfo; className?: string; alt?: string }) {
  if (category.image) {
    return <img src={category.image} alt={alt} loading="lazy" decoding="async" className={cn("object-cover", className)} />;
  }
  const Icon = EMBLEMS[category.slug];
  return (
    <div className={cn("relative flex flex-col items-center justify-center gap-1 overflow-hidden bg-secondary/40 text-primary", className)} aria-hidden>
      <Icon className="h-[38%] w-[38%]" strokeWidth={1.3} />
      <img src={monogram} alt="" className="h-[20%] w-[20%] object-contain mix-blend-lighten" />
    </div>
  );
}
