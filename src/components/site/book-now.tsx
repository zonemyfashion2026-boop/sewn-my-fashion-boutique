import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { WhatsAppIcon } from "@/components/site/icons";
import { useCart } from "@/lib/cart";
import { productsQuery, settingsQuery } from "@/lib/catalog";
import { buildBookingMessage, buildWhatsAppUrl } from "@/lib/order";
import { bookProduct } from "@/lib/store.functions";
import type { Product } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * Opens WhatsApp with the product's name and model number, then marks the product as booked
 * so it disappears from the shop straight away.
 */
export function useBookNow() {
  const { data: settings } = useSuspenseQuery(settingsQuery);
  const queryClient = useQueryClient();
  const book = useServerFn(bookProduct);
  const { items, removeItem } = useCart();
  const [pending, setPending] = useState(false);

  async function bookNow(product: Product): Promise<boolean> {
    const url = buildWhatsAppUrl(settings.whatsappNumber, buildBookingMessage(product));
    if (!url) {
      toast.error("WhatsApp booking isn't set up yet. Please try again later.");
      return false;
    }
    // Open WhatsApp first, inside the tap, so phones and browsers don't block it.
    window.open(url, "_blank", "noopener,noreferrer");
    setPending(true);
    queryClient.setQueryData(productsQuery.queryKey, (old) => old?.filter((p) => p.id !== product.id));
    try {
      const res = await book({ data: { id: product.id } });
      if (res.ok) {
        toast.success(`${product.name} is booked for you`, {
          description: "Press Send in WhatsApp to confirm your booking with us.",
        });
      } else if (res.alreadyBooked) {
        toast.error(`${product.name} was just booked by someone else`, {
          description: "Send your message anyway and we'll suggest similar pieces.",
        });
      } else {
        toast("WhatsApp is opening", { description: "Press Send in WhatsApp to book this piece." });
      }
      for (const i of items) if (i.productId === product.id) removeItem(i.productId, i.size);
      return true;
    } finally {
      await queryClient.invalidateQueries({ queryKey: ["products"] });
      setPending(false);
    }
  }

  return { bookNow, pending };
}

export function BookNowButton({
  product,
  disabled,
  className,
  size = "sm",
  onBooked,
}: {
  product: Product;
  disabled?: boolean;
  className?: string;
  size?: "sm" | "xl";
  onBooked?: () => void;
}) {
  const { bookNow, pending } = useBookNow();
  return (
    <Button
      type="button"
      variant="whatsapp"
      size={size}
      className={cn("w-full min-w-0", className)}
      disabled={disabled || pending}
      onClick={async () => {
        if (await bookNow(product)) onBooked?.();
      }}
    >
      <WhatsAppIcon /> Book Now
    </Button>
  );
}
