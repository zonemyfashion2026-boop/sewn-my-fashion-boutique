import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ChevronLeft } from "lucide-react";
import { ProductGrid } from "@/components/site/product-card";
import { EmptyState } from "@/components/site/empty-state";
import { Button } from "@/components/ui/button";
import { CATEGORIES, getCategory } from "@/lib/categories";
import { productsIn, productsQuery } from "@/lib/catalog";

export const Route = createFileRoute("/category/$slug")({
  loader: async ({ context, params }) => {
    const category = getCategory(params.slug);
    if (!category) throw notFound();
    await context.queryClient.ensureQueryData(productsQuery);
    return { slug: category.slug };
  },
  head: ({ params }) => {
    const c = getCategory(params.slug);
    const title = c ? `${c.title} — Zone My Fashion` : "Collection — Zone My Fashion";
    const description = c ? `${c.blurb} Shop the ${c.title} at Zone My Fashion.` : "Shop Zone My Fashion collections.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: CategoryPage,
});

function CategoryPage() {
  const { slug } = Route.useLoaderData();
  const category = getCategory(slug)!;
  const { data: products } = useSuspenseQuery(productsQuery);
  const list = productsIn(products, category.slug);

  return (
    <>
      <section className="relative isolate overflow-hidden">
        {category.image && <img src={category.image} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover object-[center_30%] opacity-60" />}
        <div className="absolute inset-0 -z-10 bg-hero-fade" />
        <div className="mx-auto max-w-7xl px-5 py-20 sm:px-6 sm:py-28">
          <Link to="/products" className="inline-flex items-center gap-1 text-xs uppercase tracking-[0.2em] text-muted-foreground hover:text-primary">
            <ChevronLeft className="h-4 w-4" /> All products
          </Link>
          <p className="eyebrow mt-8">{list.length} style{list.length === 1 ? "" : "s"}</p>
          <h1 className="mt-3 text-4xl text-foreground sm:text-6xl">{category.title}</h1>
          <p className="mt-4 max-w-md font-serif text-xl italic text-foreground/80">{category.blurb}</p>
          <div className="mt-8 flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <Link
                key={c.slug}
                to="/category/$slug"
                params={{ slug: c.slug }}
                className={c.slug === category.slug
                  ? "bg-gold-gradient px-5 py-2 text-[0.65rem] uppercase tracking-[0.25em] text-primary-foreground"
                  : "border border-border bg-background/60 px-5 py-2 text-[0.65rem] uppercase tracking-[0.25em] text-foreground hover:border-primary hover:text-primary"}
              >
                {c.label}
              </Link>
            ))}
          </div>
        </div>
      </section>
      <section className="mx-auto mt-12 max-w-7xl px-4 sm:px-6">
        {list.length ? (
          <ProductGrid products={list} />
        ) : (
          <EmptyState
            title={`${category.title}`}
            description={`We're adding new ${category.label.toLowerCase()} styles. Explore our other collections in the meantime.`}
            action={
              <Button asChild variant="luxeOutline" size="xl">
                <Link to="/products">Browse all products</Link>
              </Button>
            }
          />
        )}
      </section>
    </>
  );
}
