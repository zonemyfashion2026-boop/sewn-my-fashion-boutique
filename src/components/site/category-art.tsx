import monogram from "@/assets/monogram.jpg";
import type { CategoryInfo } from "@/lib/categories";
import { cn } from "@/lib/utils";

/** Category picture, or the brand's gold/emerald monogram effect when a category has no picture. */
export function CategoryArt({ category, className, alt = "" }: { category: CategoryInfo; className?: string; alt?: string }) {
  if (category.image) {
    return <img src={category.image} alt={alt} loading="lazy" decoding="async" className={className} />;
  }
  return (
    <div className={cn("relative flex items-center justify-center overflow-hidden bg-background", className)} aria-hidden>
      <div className="absolute -left-1/4 top-0 h-3/4 w-3/4 rounded-full bg-emerald/30 blur-3xl animate-pulse" />
      <div className="absolute -right-1/4 bottom-0 h-3/4 w-3/4 rounded-full bg-gold/20 blur-3xl animate-pulse [animation-delay:1.2s]" />
      <div className="relative aspect-square w-2/3 max-w-72">
        <div className="absolute inset-0 rounded-full border border-gold/40 animate-[spin_40s_linear_infinite]" />
        <div className="absolute inset-[12%] rounded-full border border-dashed border-gold/30 animate-[spin_60s_linear_infinite_reverse]" />
        <img src={monogram} alt="" className="absolute inset-[30%] h-[40%] w-[40%] object-contain mix-blend-lighten" />
      </div>
    </div>
  );
}
