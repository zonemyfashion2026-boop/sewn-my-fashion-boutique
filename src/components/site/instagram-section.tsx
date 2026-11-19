import { Instagram } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SectionHeading } from "./section-heading";
import { instagramHandle } from "@/lib/format";

export function InstagramSection({ url }: { url: string }) {
  const handle = instagramHandle(url);
  if (!handle) return null;
  const profile = url.split("?")[0]!.replace(/\/$/, "");
  const embed = `${profile}/embed/`;
  return (
    <section className="mx-auto mt-24 max-w-7xl px-4 sm:px-6" aria-labelledby="insta-title">
      <SectionHeading eyebrow="Follow our new arrivals" title="On Instagram" subtitle="Fresh looks posted every day — see them first." />
      <div className="mt-10 grid gap-6 lg:grid-cols-[1fr_1.4fr] lg:items-center">
        <div className="rounded-sm border border-border bg-card p-8 text-center lg:text-left">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gold-gradient text-primary-foreground lg:mx-0">
            <Instagram className="h-7 w-7" />
          </div>
          <p id="insta-title" className="mt-5 font-display text-xl tracking-[0.1em] text-foreground">{handle}</p>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Browse our latest posts, reels and styling ideas right here, or open the full profile on Instagram to follow us.
          </p>
          <Button asChild variant="luxe" size="xl" className="mt-6">
            <a href={profile} target="_blank" rel="noopener noreferrer">
              <Instagram /> View Instagram Profile
            </a>
          </Button>
        </div>
        <div className="overflow-hidden rounded-sm border border-border bg-ivory">
          <iframe
            src={embed}
            title={`${handle} on Instagram`}
            loading="lazy"
            className="h-[560px] w-full sm:h-[640px]"
          />
        </div>
      </div>
    </section>
  );
}
