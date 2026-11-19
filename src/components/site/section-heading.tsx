import { cn } from "@/lib/utils";

export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  align = "center",
  className,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  align?: "center" | "left";
  className?: string;
}) {
  return (
    <div className={cn(align === "center" ? "mx-auto text-center" : "text-left", "max-w-2xl", className)}>
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h2 className="mt-3 text-2xl text-foreground sm:text-4xl">{title}</h2>
      <div className={cn("mt-4 flex items-center gap-3", align === "center" ? "justify-center" : "justify-start")}>
        <span className="h-px w-10 bg-primary/50" />
        <span className="h-1.5 w-1.5 rotate-45 bg-secondary ring-1 ring-primary/60" />
        <span className="h-px w-10 bg-primary/50" />
      </div>
      {subtitle && <p className="mt-4 font-serif text-lg italic text-muted-foreground sm:text-xl">{subtitle}</p>}
    </div>
  );
}
