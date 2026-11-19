import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import boutiqueImg from "@/assets/about-boutique.jpg";
import { Button } from "@/components/ui/button";
import { SectionHeading } from "@/components/site/section-heading";
import { settingsQuery } from "@/lib/catalog";

export const Route = createFileRoute("/about")({
  loader: ({ context }) => context.queryClient.ensureQueryData(settingsQuery),
  head: () => ({
    meta: [
      { title: "About Us — Zone My Fashion" },
      { name: "description", content: "Our story, mission and fashion philosophy at Zone My Fashion." },
      { property: "og:title", content: "About Us — Zone My Fashion" },
      { property: "og:description", content: "Our story, mission and fashion philosophy." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
  const { data: settings } = useSuspenseQuery(settingsQuery);
  const a = settings.about;
  const images = a.images.length ? a.images : [boutiqueImg];
  const blocks = [
    { title: "Our Mission", text: a.mission },
    { title: "Our Vision", text: a.vision },
    { title: "Fashion Philosophy", text: a.philosophy },
  ];
  return (
    <div className="bg-emerald-glow">
      <div className="mx-auto max-w-6xl px-4 pt-14 sm:px-6 sm:pt-20">
        <SectionHeading eyebrow="About us" title={a.companyName} subtitle={settings.tagline} />
        <p className="mx-auto mt-8 max-w-2xl text-center font-serif text-xl leading-relaxed text-foreground/85">{a.intro}</p>
        <div className="mt-12 overflow-hidden rounded-sm border border-border shadow-card">
          <img src={images[0]} alt={`${a.companyName} boutique`} loading="lazy" className="aspect-[16/9] w-full object-cover" />
        </div>
        <section className="mx-auto mt-16 max-w-3xl text-center">
          <p className="eyebrow">Brand story</p>
          <h2 className="mt-3 text-2xl text-foreground sm:text-3xl">How it began</h2>
          <p className="mt-5 leading-relaxed text-muted-foreground">{a.story}</p>
        </section>
        <div className="mt-14 grid gap-5 md:grid-cols-3">
          {blocks.map((b) => (
            <div key={b.title} className="rounded-sm border border-border bg-card p-7">
              <h3 className="text-lg text-primary">{b.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{b.text}</p>
            </div>
          ))}
        </div>
        {images.length > 1 && (
          <div className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-3">
            {images.slice(1).map((src) => (
              <img key={src} src={src} alt="" loading="lazy" className="aspect-square w-full rounded-sm border border-border object-cover" />
            ))}
          </div>
        )}
        <div className="mt-14 text-center">
          <Button asChild variant="luxe" size="xl"><Link to="/products">Explore the collection</Link></Button>
        </div>
      </div>
    </div>
  );
}
