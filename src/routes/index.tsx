import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Gem, Ruler } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CollectionNav } from "@/components/site/collection-nav";
import { InstagramSection } from "@/components/site/instagram-section";
import { WhatsAppIcon } from "@/components/site/icons";
import { productsQuery, settingsQuery } from "@/lib/catalog";

export const Route = createFileRoute("/")({
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(productsQuery),
      context.queryClient.ensureQueryData(settingsQuery),
    ]),
  head: () => ({
    meta: [
      { title: "Zone My Fashion — Style That Speaks" },
      {
        name: "description",
        content: "Shop Zone My Fashion collections: offers, combos, jeans, tops, traditional wear, footwear, accessories, kids and inner wears.",
      },
      { property: "og:title", content: "Zone My Fashion — Style That Speaks" },
      { property: "og:description", content: "Explore our collections, choose your size and order on WhatsApp." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const { data: settings } = useSuspenseQuery(settingsQuery);

  return (
    <>
      <section id="collections" className="mx-auto max-w-7xl px-5 pt-6 sm:px-6 sm:pt-10">
        <h1 className="text-center text-xl text-foreground sm:text-3xl">{settings.brandName}</h1>
        <p className="mt-2 text-center text-sm text-muted-foreground">{settings.heroHeadline}</p>
        <div className="mt-6"><CollectionNav /></div>
        <div className="mt-5 text-center"><Button asChild variant="luxeOutline" size="sm"><Link to="/products">Shop all collections</Link></Button></div>
      </section>

      {/* Promise strip */}
      <section className="mt-20 border-y border-border bg-card">
        <div className="mx-auto grid max-w-7xl grid-cols-1 divide-y divide-border px-5 sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:px-6">
          {[
            { icon: Gem, title: "Premium Quality", text: "Hand-picked fabrics & finishes" },
            { icon: Ruler, title: "Size-wise Stock", text: "Choose the fit that's right for you" },
            { icon: WhatsAppIcon, title: "Order on WhatsApp", text: "Personal help, every order" },
          ].map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex items-center gap-4 py-5 sm:justify-center sm:px-4">
              <Icon className="h-6 w-6 shrink-0 text-primary" strokeWidth={1.4} />
              <div>
                <p className="font-display text-sm tracking-[0.12em] text-foreground">{title}</p>
                <p className="text-xs text-muted-foreground">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <InstagramSection url={settings.instagramUrl} />
    </>
  );
}
