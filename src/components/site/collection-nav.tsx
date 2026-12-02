import { Link } from "@tanstack/react-router";
import { CATEGORIES } from "@/lib/categories";
import { CategoryArt } from "./category-art";

export function CollectionNav() {
  return (
    <nav aria-label="Shop collections" className="grid grid-cols-3 gap-x-4 gap-y-5 sm:grid-cols-5 lg:grid-cols-9">
      {CATEGORIES.map((c) => (
        <Link key={c.slug} to="/category/$slug" params={{ slug: c.slug }} className="group flex min-w-0 flex-col items-center gap-2 text-center">
          <span className="block aspect-square w-full max-w-24 overflow-hidden rounded-full border border-primary/60 p-1 transition-colors group-hover:border-primary group-focus-visible:ring-2 group-focus-visible:ring-ring sm:max-w-28">
            <CategoryArt category={c} className="h-full w-full rounded-full transition-transform motion-safe:group-hover:scale-105" />
          </span>
          <span className="min-h-10 text-sm leading-5 text-foreground group-hover:text-primary">{c.label}</span>
        </Link>
      ))}
    </nav>
  );
}