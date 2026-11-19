import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { SectionHeading } from "@/components/site/section-heading";
import { ProductGrid } from "@/components/site/product-card";
import { EmptyState } from "@/components/site/empty-state";
import { CATEGORIES } from "@/lib/categories";
import { productsIn, productsQuery } from "@/lib/catalog";

export const Route = createFileRoute("/products")({
  loader: ({ context }) => context.queryClient.ensureQueryData(productsQuery),
  head: () => ({
    meta: [
      { title: "All Products — Zone My Fashion" },
      { name: "description", content: "Browse every Combo, Jeans and Tops style from Zone My Fashion with live size-wise stock." },
      { property: "og:title", content: "All Products — Zone My Fashion" },
      { property: "og:description", content: "Combo, Jeans and Tops collections with live size-wise stock." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ProductsPage,
});

function ProductsPage() {
  const { data: products } = useSuspenseQuery(productsQuery);
  return (
    <div className="bg-emerald-glow">
      <div className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 sm:pt-20">
        <SectionHeading eyebrow="The full edit" title="All Products" subtitle="Combo sets, jeans and tops — find your perfect piece." />
        <nav aria-label="Jump to collection" className="sticky top-16 z-30 -mx-4 mt-10 flex justify-center gap-2 border-y border-border bg-background/90 px-4 py-3 backdrop-blur sm:top-20">
          {CATEGORIES.map((c) => (
            <a key={c.slug} href={`#${c.slug}`} className="border border-border px-4 py-2 text-[0.65rem] uppercase tracking-[0.25em] text-foreground transition-colors hover:border-primary hover:text-primary sm:px-6">
              {c.label}
            </a>
          ))}
        </nav>
      </div>
      {CATEGORIES.map((c) => {
        const list = productsIn(products, c.slug);
        return (
          <section key={c.slug} id={c.slug} className="mx-auto mt-16 max-w-7xl scroll-mt-36 px-4 sm:px-6" aria-labelledby={`${c.slug}-title`}>
            <div className="flex items-end justify-between gap-4 border-b border-border pb-4">
              <div>
                <p className="eyebrow">{list.length} style{list.length === 1 ? "" : "s"}</p>
                <h2 id={`${c.slug}-title`} className="mt-2 text-2xl text-foreground sm:text-3xl">{c.title}</h2>
              </div>
              <Link to="/category/$slug" params={{ slug: c.slug }} className="text-xs uppercase tracking-[0.2em] text-primary hover:underline">
                View all
              </Link>
            </div>
            <div className="mt-8">
              {list.length ? (
                <ProductGrid products={list} />
              ) : (
                <EmptyState title={`${c.title} is coming soon`} description={`New ${c.label.toLowerCase()} styles are being added. Check back shortly or message us on WhatsApp for the latest arrivals.`} />
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
