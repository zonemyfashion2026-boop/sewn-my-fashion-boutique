import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { WhatsAppIcon } from "@/components/site/icons";
import { bookingDetailsSchema } from "@/lib/booking-schema";
import { useCart } from "@/lib/cart";
import { productsQuery, settingsQuery } from "@/lib/catalog";
import { formatINR } from "@/lib/format";
import { buildBookingMessage, buildWhatsAppUrl, type BookingDetails } from "@/lib/order";
import { bookProduct } from "@/lib/store.functions";
import type { Product } from "@/lib/types";
import { cn } from "@/lib/utils";

const DETAILS_KEY = "zmf-booking-details-v1";

/**
 * Opens WhatsApp to the store's number with the product and the customer's details,
 * then marks the product as booked so it disappears from the shop straight away.
 */
export function useBookNow() {
  const { data: settings } = useSuspenseQuery(settingsQuery);
  const queryClient = useQueryClient();
  const book = useServerFn(bookProduct);
  const { items, removeItem } = useCart();
  const [pending, setPending] = useState(false);

  async function bookNow(product: Product, details: BookingDetails): Promise<boolean> {
    const url = buildWhatsAppUrl(settings.whatsappNumber, buildBookingMessage(product, details));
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
          description: "Press Send in WhatsApp so we receive your booking details.",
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

type Errors = Partial<Record<"name" | "phone" | "address", string>>;

export function BookNowButton({
  product,
  size: chosenSize,
  disabled,
  className,
  buttonSize = "sm",
  onBooked,
}: {
  product: Product;
  /** Size picked on the product page, if any. */
  size?: string | null;
  disabled?: boolean;
  className?: string;
  buttonSize?: "sm" | "xl";
  onBooked?: () => void;
}) {
  const { bookNow, pending } = useBookNow();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [errors, setErrors] = useState<Errors>({});

  useEffect(() => {
    if (!open) return;
    try {
      const saved = JSON.parse(window.localStorage.getItem(DETAILS_KEY) ?? "null") as Partial<Record<"name" | "phone" | "address", string>> | null;
      if (saved) {
        setName((v) => v || saved.name || "");
        setPhone((v) => v || saved.phone || "");
        setAddress((v) => v || saved.address || "");
      }
    } catch {
      // ignore unreadable saved details
    }
  }, [open]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = bookingDetailsSchema.safeParse({ name, phone, address });
    if (!parsed.success) {
      const next: Errors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof Errors;
        if (!next[key]) next[key] = issue.message;
      }
      setErrors(next);
      return;
    }
    setErrors({});
    try {
      window.localStorage.setItem(DETAILS_KEY, JSON.stringify(parsed.data));
    } catch {
      // storage blocked — booking still works
    }
    const firstInStock = product.sizes.find((s) => s.stock > 0)?.size ?? null;
    const size = chosenSize ?? (product.sizes.filter((s) => s.stock > 0).length === 1 ? firstInStock : null);
    const done = await bookNow(product, { ...parsed.data, size });
    if (done) {
      setOpen(false);
      onBooked?.();
    }
  }

  return (
    <>
      <Button
        type="button"
        variant="whatsapp"
        size={buttonSize}
        className={cn("w-full min-w-0", className)}
        disabled={disabled || pending}
        onClick={() => setOpen(true)}
      >
        <WhatsAppIcon /> Book Now
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90svh] overflow-y-auto border-border bg-card sm:max-w-md">
          <DialogHeader>
            <p className="eyebrow">Book now</p>
            <DialogTitle className="font-display text-xl tracking-[0.06em] text-foreground">{product.name}</DialogTitle>
            <DialogDescription>
              {formatINR(product.price)}
              {chosenSize ? ` · Size ${chosenSize}` : ""} · Add your details and we'll send them to us on WhatsApp.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={submit} className="mt-2 space-y-4" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor={`bk-name-${product.id}`}>Your name (optional)</Label>
              <Input id={`bk-name-${product.id}`} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={80} className="h-11" />
              {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`bk-phone-${product.id}`}>Contact number</Label>
              <Input
                id={`bk-phone-${product.id}`}
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="98765 43210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                maxLength={20}
                aria-invalid={!!errors.phone}
                className="h-11"
              />
              {errors.phone && <p className="text-xs text-destructive">{errors.phone}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`bk-address-${product.id}`}>Delivery address</Label>
              <Textarea
                id={`bk-address-${product.id}`}
                autoComplete="street-address"
                placeholder="House no., street, area, city, PIN code"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                maxLength={500}
                rows={3}
                aria-invalid={!!errors.address}
              />
              {errors.address && <p className="text-xs text-destructive">{errors.address}</p>}
            </div>
            <Button type="submit" variant="whatsapp" size="xl" className="w-full" disabled={pending}>
              <WhatsAppIcon /> Continue to WhatsApp
            </Button>
            <p className="text-center text-xs text-muted-foreground">WhatsApp opens with your details filled in — just press Send.</p>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
