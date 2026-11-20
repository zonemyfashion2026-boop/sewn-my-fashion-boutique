import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight, Gem, Ruler, Truck } from "lucide-react";
import monogram from "@/assets/monogram.jpg";
import { Button } from "@/components/ui/button";
import { SectionHeading } from "@/components/site/section-heading";
import { ProductGrid } from "@/components/site/product-card";
import { EmptyState } from "@/components/site/empty-state";
import { InstagramSection } from "@/components/site/instagram-section";
import { WhatsAppIcon } from "@/components/site/icons";
import { CATEGORIES } from "@/lib/categories";
import { featuredProducts, productsIn, productsQuery, settingsQuery } from "@/lib/catalog";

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
        content: "Premium women's fashion: exclusive Jeans, Tops and Combo collections. Pick your size and order on WhatsApp.",
      },
      { property: "og:title", content: "Zone My Fashion — Style That Speaks" },
      { property: "og:description", content: "Exclusive Jeans, Tops and Combo collections. Order easily on WhatsApp." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const { data: products } = useSuspenseQuery(productsQuery);
  const { data: settings } = useSuspenseQuery(settingsQuery);
  const featured = featuredProducts(products);
  const [first, ...rest] = settings.heroHeadline.split(". ");

  return (
    <>
      {/* Hero */}
      <section className="relative isolate -mt-px overflow-hidden">
        <div className="absolute inset-0 -z-10 overflow-hidden bg-background" aria-hidden>
          <div className="absolute -left-32 top-10 h-[28rem] w-[28rem] rounded-full bg-emerald/30 blur-3xl animate-pulse" />
          <div className="absolute -right-24 bottom-0 h-[32rem] w-[32rem] rounded-full bg-gold/20 blur-3xl animate-pulse [animation-delay:1.2s]" />
          <div className="absolute right-[8%] top-1/2 hidden h-[26rem] w-[26rem] -translate-y-1/2 items-center justify-center md:flex">
            <div className="absolute inset-0 rounded-full border border-gold/40 animate-[spin_40s_linear_infinite]" />
            <div className="absolute inset-8 rounded-full border border-dashed border-gold/30 animate-[spin_60s_linear_infinite_reverse]" />
            <img src={monogram} alt="" className="h-40 w-40 object-contain mix-blend-lighten animate-fade-up" />
          </div>
          <div className="absolute inset-0 bg-hero-fade" />
        </div>
        <div className="mx-auto flex min-h-[calc(100svh-4rem)] max-w-7xl items-end px-5 pb-14 pt-40 sm:px-6 md:min-h-[min(88vh,820px)] md:items-center md:pb-20">
          <div className="max-w-xl">
            <p className="eyebrow animate-fade-up">{settings.tagline}</p>
            <h1 className="animate-fade-up mt-5 text-4xl leading-[1.1] text-foreground [animation-delay:120ms] sm:text-6xl">
              {rest.length ? (
                <>
                  {first}.<br />
                  <span className="text-gold-gradient">{rest.join(". ")}</span>
                </>
              ) : (
                settings.heroHeadline
              )}
            </h1>
            <p className="animate-fade-up mt-6 max-w-md font-serif text-lg italic leading-relaxed text-foreground/80 [animation-delay:240ms] sm:text-xl">
              {settings.heroDescription}
            </p>
            <div className="animate-fade-up mt-9 flex flex-col gap-3 [animation-delay:360ms] sm:flex-row">
              <Button asChild variant="luxe" size="xl">
                <a href="#collections">
                  Explore Collection <ArrowRight />
                </a>
              </Button>
              <Button asChild variant="luxeOutline" size="xl">
                <Link to="/products">Shop Now</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Promise strip */}
      <section className="border-y border-border bg-card">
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

      {/* Categories */}
      <section id="collections" className="mx-auto mt-20 max-w-7xl scroll-mt-24 px-4 sm:px-6">
        <SectionHeading eyebrow="Shop by category" title="Our Collections" subtitle="Three signature edits, one unmistakable style." />
        <div className="mt-12 grid gap-4 sm:grid-cols-3 sm:gap-6">
          {CATEGORIES.map((c, i) => {
            const count = productsIn(products, c.slug).length;
            return (
              <Link
                key={c.slug}
                to="/category/$slug"
                params={{ slug: c.slug }}
                className="animate-fade-up group relative block aspect-[4/5] overflow-hidden rounded-sm border border-border shadow-card sm:aspect-[3/4]"
                style={{ animationDelay: `${i * 120}ms` }}
              >
                <img src={c.image} alt={`${c.title}`} loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-1000 group-hover:scale-110" />
                <div className="absolute inset-0 bg-card-fade" />
                <div className="absolute inset-3 border border-primary/0 transition-colors duration-500 group-hover:border-primary/50" />
                <div className="absolute inset-x-0 bottom-0 p-6 text-center">
                  <p className="eyebrow">{count > 0 ? `${count} style${count === 1 ? "" : "s"}` : "Explore"}</p>
                  <h3 className="mt-2 text-3xl tracking-[0.2em] text-foreground">{c.label.toUpperCase()}</h3>
                  <p className="mt-2 font-serif text-base italic text-foreground/75">{c.blurb}</p>
                  <span className="mt-5 inline-flex h-11 items-center gap-2 border border-primary/70 px-6 text-[0.65rem] font-medium uppercase tracking-[0.25em] text-primary transition-all duration-300 group-hover:bg-primary group-hover:text-primary-foreground">
                    Explore Collection <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Featured */}
      <section className="mx-auto mt-24 max-w-7xl px-4 sm:px-6">
        <SectionHeading eyebrow="Handpicked for you" title="Featured Products" subtitle="Our latest favourites, ready to wear." />
        <div className="mt-12">
          {featured.length ? (
            <>
              <ProductGrid products={featured} />
              <div className="mt-10 text-center">
                <Button asChild variant="luxeOutline" size="xl">
                  <Link to="/products">View all products <ArrowRight /></Link>
                </Button>
              </div>
            </>
          ) : (
            <EmptyState
              title="New arrivals are on their way"
              description="Our latest pieces are being styled and photographed. Follow us on Instagram to see them first."
              action={
                <Button asChild variant="luxe" size="xl">
                  <a href={settings.instagramUrl} target="_blank" rel="noopener noreferrer">See latest on Instagram</a>
                </Button>
              }
            />
          )}
        </div>
      </section>

      <InstagramSection url={settings.instagramUrl} />
    </>
  );
}
