import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Facebook, Instagram, Link2, Mail, MapPin, Phone } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { SectionHeading } from "@/components/site/section-heading";
import { WhatsAppIcon } from "@/components/site/icons";
import { settingsQuery } from "@/lib/catalog";
import { instagramHandle } from "@/lib/format";
import { buildEnquiryMessage, buildWhatsAppUrl } from "@/lib/order";

export const Route = createFileRoute("/contact")({
  loader: ({ context }) => context.queryClient.ensureQueryData(settingsQuery),
  head: () => ({
    meta: [
      { title: "Contact Us — Zone My Fashion" },
      { name: "description", content: "Reach Zone My Fashion on WhatsApp, phone, email or Instagram." },
      { property: "og:title", content: "Contact Us — Zone My Fashion" },
      { property: "og:description", content: "Reach us on WhatsApp, phone, email or Instagram." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ContactPage,
});

function Item({ icon, label, value, href }: { icon: ReactNode; label: string; value: string; href?: string }) {
  const body = value || <span className="italic text-muted-foreground">Coming soon</span>;
  return (
    <div className="flex gap-4 rounded-sm border border-border bg-card p-5">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-primary/40 text-primary">{icon}</div>
      <div className="min-w-0">
        <p className="eyebrow">{label}</p>
        <div className="mt-1.5 break-words text-sm text-foreground">
          {value && href ? <a href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer" className="hover:text-primary">{value}</a> : body}
        </div>
      </div>
    </div>
  );
}

function ContactPage() {
  const { data: s } = useSuspenseQuery(settingsQuery);
  const wa = buildWhatsAppUrl(s.whatsappNumber, buildEnquiryMessage(s.brandName));
  return (
    <div className="mx-auto max-w-6xl px-4 pt-14 sm:px-6 sm:pt-20">
      <SectionHeading eyebrow="Contact us" title="We'd love to hear from you" subtitle="Questions about sizes, stock or delivery? Reach out any time." />
      {wa && (
        <div className="mt-10 text-center">
          <Button asChild variant="whatsapp" size="xl"><a href={wa} target="_blank" rel="noopener noreferrer"><WhatsAppIcon /> Chat on WhatsApp</a></Button>
        </div>
      )}
      <div className="mt-10 grid gap-4 md:grid-cols-2">
        <Item icon={<MapPin className="h-5 w-5" />} label="Address" value={s.address} {...(s.mapsUrl ? { href: s.mapsUrl } : {})} />
        <Item icon={<Phone className="h-5 w-5" />} label="Phone" value={s.phone} href={`tel:${s.phone.replace(/\s/g, "")}`} />
        <Item icon={<Mail className="h-5 w-5" />} label="Email" value={s.email} href={`mailto:${s.email}`} />
        <Item icon={<WhatsAppIcon className="h-5 w-5" />} label="WhatsApp" value={s.whatsappNumber} {...(wa ? { href: wa } : {})} />
        <Item icon={<Instagram className="h-5 w-5" />} label="Instagram" value={instagramHandle(s.instagramUrl)} href={s.instagramUrl} />
        <Item icon={<Facebook className="h-5 w-5" />} label="Facebook" value={s.facebookUrl ? "Visit our page" : ""} href={s.facebookUrl} />
        {s.otherLinks.map((l) => (
          <Item key={l.url} icon={<Link2 className="h-5 w-5" />} label={l.label} value={l.url} href={l.url} />
        ))}
      </div>
      {s.mapsEmbedUrl.startsWith("https://") && (
        <div className="mt-10 overflow-hidden rounded-sm border border-border">
          <iframe src={s.mapsEmbedUrl} title="Store location" loading="lazy" className="h-80 w-full" referrerPolicy="no-referrer-when-downgrade" />
        </div>
      )}
    </div>
  );
}
