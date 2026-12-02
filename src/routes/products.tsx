import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { SectionHeading } from "@/components/site/section-heading";
import { ProductBrowser } from "@/components/site/product-browser";
import { productsQuery } from "@/lib/catalog";

export const Route = createFileRoute("/products")({
  loader: ({ context }) => context.queryClient.ensureQueryData(productsQuery),
  head: () => ({
    meta: [
      { title: "All Products — Zone My Fashion" },
      { name: "description", content: "Shop combos, offers, jeans, tops, traditional wear, footwear, accessories, kids and inner wears at Zone My Fashion." },
      { property: "og:title", content: "All Products — Zone My Fashion" },
      { property: "og:description", content: "Choose a collection, then find your size with live availability." },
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
      <section className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 sm:pt-16">
        <SectionHeading eyebrow="The full edit" title="All Products" />
        <div className="mt-8"><ProductBrowser products={products} /></div>
      </section>
    </div>
  );
}
