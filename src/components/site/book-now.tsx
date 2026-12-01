import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { WhatsAppIcon } from "@/components/site/icons";
import { AlertTriangle } from "lucide-react";
import { bookingDetailsSchema } from "@/lib/booking-schema";
import type { z } from "zod";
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
    } catch (e) {
      console.error("booking update failed", e);
      toast("WhatsApp is opening", { description: "Press Send in WhatsApp to book this piece." });
      return true;
    } finally {
      await queryClient.invalidateQueries({ queryKey: ["products"] });
      setPending(false);
    }
  }

  return { bookNow, pending };
}

type Field = "name" | "phone" | "address" | "pincode" | "landmark";
type Errors = Partial<Record<Field, string>>;
type Confirmed = z.output<typeof bookingDetailsSchema>;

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
  const [pincode, setPincode] = useState("");
  const [landmark, setLandmark] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [confirming, setConfirming] = useState<Confirmed | null>(null);

  const inStock = product.sizes.filter((s) => s.stock > 0);
  const size = chosenSize ?? (inStock.length === 1 ? (inStock[0]?.size ?? null) : null);

  useEffect(() => {
    if (!open) {
      setConfirming(null);
      return;
    }
    try {
      const saved = JSON.parse(window.localStorage.getItem(DETAILS_KEY) ?? "null") as Partial<Record<Field, string>> | null;
      if (saved) {
        setName((v) => v || saved.name || "");
        setPhone((v) => v || saved.phone || "");
        setAddress((v) => v || saved.address || "");
        setPincode((v) => v || saved.pincode || "");
        setLandmark((v) => v || saved.landmark || "");
      }
    } catch {
      // ignore unreadable saved details
    }
  }, [open]);

  function review(e: FormEvent) {
    e.preventDefault();
    const parsed = bookingDetailsSchema.safeParse({ name, phone, address, pincode, landmark });
    if (!parsed.success) {
      const next: Errors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as Field;
        if (!next[key]) next[key] = issue.message;
      }
      setErrors(next);
      return;
    }
    setErrors({});
    setConfirming(parsed.data);
  }

  async function confirm() {
    if (!confirming || !size) return;
    try {
      window.localStorage.setItem(DETAILS_KEY, JSON.stringify(confirming));
    } catch {
      // storage blocked — booking still works
    }
    const done = await bookNow(product, { ...confirming, size });
    if (done) {
      setOpen(false);
      onBooked?.();
    }
  }

  const id = (f: Field) => `bk-${f}-${product.id}`;

  return (
    <>
      <Button
        type="button"
        variant="whatsapp"
        size={buttonSize}
        className={cn("w-full min-w-0", className)}
        disabled={disabled || pending || !size}
        onClick={() => setOpen(true)}
      >
        <WhatsAppIcon /> Book Now
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90svh] overflow-y-auto border-border bg-card sm:max-w-md">
          <DialogHeader>
            <p className="eyebrow">{confirming ? "Confirm booking" : "Book now"}</p>
            <DialogTitle className="font-display text-xl tracking-[0.06em] text-foreground">{product.name}</DialogTitle>
            <DialogDescription>
              {formatINR(product.price)}
              {size ? ` · Size ${size}` : ""}
              {confirming ? " · Please check your details." : " · Add your details and we'll send them to us on WhatsApp."}
            </DialogDescription>
          </DialogHeader>

          {confirming ? (
            <div className="mt-2 space-y-4">
              <dl className="space-y-2 rounded-md border border-border bg-background/40 p-4 text-sm">
                {confirming.name ? <SummaryRow label="Name" value={confirming.name} /> : null}
                <SummaryRow label="Contact number" value={confirming.phone} />
                <SummaryRow label="Delivery address" value={confirming.address} />
                {confirming.landmark ? <SummaryRow label="Landmark" value={confirming.landmark} /> : null}
                <SummaryRow label="PIN code" value={confirming.pincode} />
              </dl>
              <div role="alert" className="flex gap-3 rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm text-foreground">
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />
                <p>
                  <strong className="font-semibold">Once you book, you can't take it back.</strong> This piece will be reserved for you and
                  removed from the shop.
                </p>
              </div>
              <p className="text-center text-sm text-foreground">Are you sure you want to book this?</p>
              <div className="grid grid-cols-2 gap-3">
                <Button type="button" variant="outline" size="xl" disabled={pending} onClick={() => setConfirming(null)}>
                  No, go back
                </Button>
                <Button type="button" variant="whatsapp" size="xl" disabled={pending} onClick={confirm}>
                  <WhatsAppIcon /> Yes, book it
                </Button>
              </div>
              <p className="text-center text-xs text-muted-foreground">WhatsApp opens with all your details filled in — just press Send.</p>
            </div>
          ) : (
            <form onSubmit={review} className="mt-2 space-y-4" noValidate>
              <div className="space-y-1.5">
                <Label htmlFor={id("name")}>Your name (optional)</Label>
                <Input id={id("name")} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={80} className="h-11" />
                {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={id("phone")}>Contact number</Label>
                <Input
                  id={id("phone")}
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
                <Label htmlFor={id("address")}>Delivery address</Label>
                <Textarea
                  id={id("address")}
                  autoComplete="street-address"
                  placeholder="House no., street, area, city"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  maxLength={500}
                  rows={3}
                  aria-invalid={!!errors.address}
                />
                {errors.address && <p className="text-xs text-destructive">{errors.address}</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={id("landmark")}>Landmark (optional)</Label>
                <Input
                  id={id("landmark")}
                  placeholder="Near temple, school, bus stop…"
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  maxLength={120}
                  aria-invalid={!!errors.landmark}
                  className="h-11"
                />
                {errors.landmark && <p className="text-xs text-destructive">{errors.landmark}</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={id("pincode")}>PIN code</Label>
                <Input
                  id={id("pincode")}
                  inputMode="numeric"
                  autoComplete="postal-code"
                  placeholder="600001"
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                  maxLength={7}
                  aria-invalid={!!errors.pincode}
                  className="h-11"
                />
                {errors.pincode && <p className="text-xs text-destructive">{errors.pincode}</p>}
              </div>
              <Button type="submit" variant="whatsapp" size="xl" className="w-full">
                Confirm booking
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[7.5rem_1fr] gap-2">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="break-words text-foreground">{value}</dd>
    </div>
  );
}
