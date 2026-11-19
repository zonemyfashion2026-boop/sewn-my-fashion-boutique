import { Link } from "@tanstack/react-router";
import monogram from "@/assets/monogram.jpg.asset.json";
import { cn } from "@/lib/utils";

export function BrandWordmark({ className }: { className?: string }) {
  return (
    <span className={cn("font-display tracking-[0.18em] text-gold-gradient", className)}>
      ZONE <span className="text-emerald [-webkit-text-fill-color:currentColor]">MY</span> FASHION
    </span>
  );
}

export function BrandLockup({ logoUrl, compact = false }: { logoUrl?: string | null; compact?: boolean }) {
  return (
    <Link to="/" className="group flex items-center gap-2.5 sm:gap-3" aria-label="Zone My Fashion — home">
      <img
        src={logoUrl || monogram.url}
        alt=""
        width={160}
        height={152}
        className={cn(
          "mix-blend-lighten object-contain transition-transform duration-500 group-hover:scale-105",
          compact ? "h-10 w-10" : "h-11 w-11 sm:h-14 sm:w-14",
        )}
      />
      <span className="flex flex-col leading-none">
        <BrandWordmark className={compact ? "text-sm" : "text-[0.95rem] sm:text-xl"} />
        <span className="mt-1 hidden font-sans text-[0.55rem] uppercase tracking-[0.4em] text-muted-foreground sm:block">
          Your Style. Your Zone.
        </span>
      </span>
    </Link>
  );
}
