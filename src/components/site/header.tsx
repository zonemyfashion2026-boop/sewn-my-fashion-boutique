import { Link } from "@tanstack/react-router";
import { CategoryArt } from "@/components/site/category-art";
import { Menu, ShoppingBag, ShieldCheck, ChevronRight } from "lucide-react";
import { useState } from "react";
import { Sheet, SheetContent, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { BrandLockup, BrandWordmark } from "./brand";
import { useCart } from "@/lib/cart";
import { CATEGORIES } from "@/lib/categories";

const NAV = [
  { to: "/", label: "Home" },
  { to: "/products", label: "Products" },
  { to: "/about", label: "About Us" },
  { to: "/contact", label: "Contact Us" },
] as const;

export function SiteHeader({ logoUrl }: { logoUrl: string | null }) {
  const [open, setOpen] = useState(false);
  const { count } = useCart();

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/85 backdrop-blur-md">
      <div className="mx-auto grid h-16 max-w-7xl grid-cols-[3rem_1fr_3rem] items-center px-3 sm:h-20 sm:px-6">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open menu"
          className="flex h-11 w-11 items-center justify-center rounded-full text-primary transition-colors hover:bg-muted"
        >
          <Menu className="h-6 w-6" strokeWidth={1.5} />
        </button>

        <div className="flex justify-center">
          <BrandLockup logoUrl={logoUrl} />
        </div>

        <Link
          to="/cart"
          aria-label={`Shopping bag, ${count} item${count === 1 ? "" : "s"}`}
          className="relative ml-auto flex h-11 w-11 items-center justify-center rounded-full text-primary transition-colors hover:bg-muted"
        >
          <ShoppingBag className="h-6 w-6" strokeWidth={1.5} />
          {count > 0 && (
            <span className="absolute right-0.5 top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-secondary px-1 text-[0.65rem] font-semibold text-secondary-foreground ring-2 ring-background">
              {count > 99 ? "99+" : count}
            </span>
          )}
        </Link>
      </div>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="flex w-[86%] max-w-sm flex-col border-border bg-card p-0">
          <div className="bg-emerald-glow px-6 pb-6 pt-8">
            <SheetTitle className="sr-only">Menu</SheetTitle>
            <SheetDescription className="sr-only">Site navigation</SheetDescription>
            <BrandWordmark className="text-lg" />
            <p className="mt-2 font-serif text-base italic text-muted-foreground">Your Style. Your Zone.</p>
          </div>
          <div className="gold-rule" />
          <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Main">
            {NAV.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setOpen(false)}
                activeOptions={{ exact: true }}
                activeProps={{ className: "text-primary" }}
                className="flex items-center justify-between rounded-sm px-3 py-3.5 font-display text-base tracking-[0.12em] transition-colors hover:bg-muted hover:text-primary"
              >
                {item.label}
                <ChevronRight className="h-4 w-4 opacity-50" />
              </Link>
            ))}
            <p className="eyebrow mt-6 px-3">Collections</p>
            <div className="mt-2 grid grid-cols-3 gap-2 px-3">
              {CATEGORIES.map((c) => (
                <Link
                  key={c.slug}
                  to="/category/$slug"
                  params={{ slug: c.slug }}
                  onClick={() => setOpen(false)}
                  className="group relative aspect-[3/4] overflow-hidden rounded-sm border border-border"
                >
                  <CategoryArt category={c} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110" />
                  <span className="absolute inset-0 bg-card-fade" />
                  <span className="absolute inset-x-0 bottom-2 px-1 text-center font-display text-[0.7rem] tracking-normal text-foreground">
                    {c.label}
                  </span>
                </Link>
              ))}
            </div>
          </nav>
          <div className="border-t border-border p-3">
            <Link
              to="/admin"
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 rounded-sm px-3 py-3 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-primary"
            >
              <ShieldCheck className="h-4 w-4" />
              Admin Panel
            </Link>
          </div>
        </SheetContent>
      </Sheet>
    </header>
  );
}
