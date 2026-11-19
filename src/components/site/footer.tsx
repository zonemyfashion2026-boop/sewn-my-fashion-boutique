import { Link } from "@tanstack/react-router";
import { Facebook, Instagram, Mail, MapPin, Phone } from "lucide-react";
import { BrandLockup } from "./brand";
import { WhatsAppIcon } from "./icons";
import { CATEGORIES } from "@/lib/categories";
import { buildEnquiryMessage, buildWhatsAppUrl } from "@/lib/order";
import type { SiteSettings } from "@/lib/types";

export function SiteFooter({ settings }: { settings: SiteSettings }) {
  const wa = buildWhatsAppUrl(settings.whatsappNumber, buildEnquiryMessage(settings.brandName));
  const year = new Date().getFullYear();
  return (
    <footer className="relative mt-24 border-t border-border bg-card">
      <div className="gold-rule absolute inset-x-0 top-0" />
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <BrandLockup logoUrl={settings.logoUrl} />
          <p className="mt-5 max-w-xs text-sm leading-relaxed text-muted-foreground">
            Premium women's fashion — curated jeans, tops and combo sets designed to make every outfit special.
          </p>
          <div className="mt-6 flex gap-3">
            {settings.instagramUrl && (
              <a href={settings.instagramUrl} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="flex h-10 w-10 items-center justify-center rounded-full border border-border text-primary transition-colors hover:bg-primary hover:text-primary-foreground">
                <Instagram className="h-4 w-4" />
              </a>
            )}
            {settings.facebookUrl && (
              <a href={settings.facebookUrl} target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="flex h-10 w-10 items-center justify-center rounded-full border border-border text-primary transition-colors hover:bg-primary hover:text-primary-foreground">
                <Facebook className="h-4 w-4" />
              </a>
            )}
            {wa && (
              <a href={wa} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" className="flex h-10 w-10 items-center justify-center rounded-full border border-border text-primary transition-colors hover:bg-whatsapp hover:text-whatsapp-foreground">
                <WhatsAppIcon className="h-4 w-4" />
              </a>
            )}
          </div>
        </div>

        <div>
          <h3 className="eyebrow">Explore</h3>
          <ul className="mt-5 space-y-3 text-sm">
            <li><Link to="/" className="text-muted-foreground transition-colors hover:text-primary">Home</Link></li>
            <li><Link to="/products" className="text-muted-foreground transition-colors hover:text-primary">All Products</Link></li>
            <li><Link to="/about" className="text-muted-foreground transition-colors hover:text-primary">About Us</Link></li>
            <li><Link to="/contact" className="text-muted-foreground transition-colors hover:text-primary">Contact Us</Link></li>
            <li><Link to="/cart" className="text-muted-foreground transition-colors hover:text-primary">Shopping Bag</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="eyebrow">Collections</h3>
          <ul className="mt-5 space-y-3 text-sm">
            {CATEGORIES.map((c) => (
              <li key={c.slug}>
                <Link to="/category/$slug" params={{ slug: c.slug }} className="text-muted-foreground transition-colors hover:text-primary">
                  {c.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="eyebrow">Get in touch</h3>
          <ul className="mt-5 space-y-3 text-sm text-muted-foreground">
            {settings.address && (
              <li className="flex gap-3"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />{settings.address}</li>
            )}
            {settings.phone && (
              <li><a href={`tel:${settings.phone.replace(/\s/g, "")}`} className="flex gap-3 hover:text-primary"><Phone className="h-4 w-4 shrink-0 text-primary" />{settings.phone}</a></li>
            )}
            {settings.email && (
              <li><a href={`mailto:${settings.email}`} className="flex gap-3 break-all hover:text-primary"><Mail className="h-4 w-4 shrink-0 text-primary" />{settings.email}</a></li>
            )}
            {wa && (
              <li><a href={wa} target="_blank" rel="noopener noreferrer" className="flex gap-3 hover:text-primary"><WhatsAppIcon className="h-4 w-4 shrink-0 text-primary" />Chat on WhatsApp</a></li>
            )}
            {settings.instagramUrl && (
              <li><a href={settings.instagramUrl} target="_blank" rel="noopener noreferrer" className="flex gap-3 hover:text-primary"><Instagram className="h-4 w-4 shrink-0 text-primary" />Follow us on Instagram</a></li>
            )}
            <li><Link to="/contact" className="text-primary underline-offset-4 hover:underline">All contact details →</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-5 py-6 text-xs text-muted-foreground sm:flex-row sm:px-6">
          <p>© {year} {settings.brandName}. All Rights Reserved.</p>
          <div className="flex gap-5">
            <Link to="/privacy" className="hover:text-primary">Privacy Policy</Link>
            <Link to="/terms" className="hover:text-primary">Terms &amp; Conditions</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
