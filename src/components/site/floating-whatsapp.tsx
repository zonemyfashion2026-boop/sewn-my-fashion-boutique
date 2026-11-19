import { useLocation } from "@tanstack/react-router";
import { WhatsAppIcon } from "./icons";
import { buildEnquiryMessage, buildWhatsAppUrl } from "@/lib/order";

export function FloatingWhatsApp({ number, brandName }: { number: string; brandName: string }) {
  const { pathname } = useLocation();
  const url = buildWhatsAppUrl(number, buildEnquiryMessage(brandName));
  if (!url || pathname.startsWith("/admin")) return null;
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
      className="animate-pulse-ring fixed bottom-5 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-whatsapp text-whatsapp-foreground shadow-whatsapp transition-transform duration-300 hover:-translate-y-1 hover:scale-110 sm:bottom-7 sm:right-7 sm:h-16 sm:w-16"
    >
      <WhatsAppIcon className="h-7 w-7 sm:h-8 sm:w-8" />
    </a>
  );
}
