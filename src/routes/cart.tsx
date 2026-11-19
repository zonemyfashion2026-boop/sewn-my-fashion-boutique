import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Loader2, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/site/empty-state";
import { WhatsAppIcon } from "@/components/site/icons";
import { useCart } from "@/lib/cart";
import { productsQuery, settingsQuery } from "@/lib/catalog";
import { formatINR } from "@/lib/format";
import { buildOrderMessage, buildWhatsAppUrl, cartKey, stockFor, validateCart, type CartIssue } from "@/lib/order";

export const Route = createFileRoute("/cart")({
  head: () => ({
    meta: [
      { title: "Your Shopping Bag — Zone My Fashion" },
      { name: "description", content: "Review your selected sizes and quantities, then send your order to Zone My Fashion on WhatsApp." },
      { property: "og:title", content: "Your Shopping Bag — Zone My Fashion" },
      { property: "og:description", content: "Review your bag and order on WhatsApp." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CartPage,
});

function CartPage() {
  const { items, total, count, ready, setQuantity, removeItem, clear } = useCart();
  const { data: settings } = useSuspenseQuery(settingsQuery);
  const { data: products } = useSuspenseQuery(productsQuery);
  const queryClient = useQueryClient();
  const [checking, setChecking] = useState(false);
  const [issues, setIssues] = useState<CartIssue[]>([]);

  const productById = new Map(products.map((p) => [p.id, p]));

  async function proceed() {
    if (!items.length) return void toast.error("Your bag is empty");
    setChecking(true);
    try {
      const fresh = await queryClient.fetchQuery({ ...productsQuery, staleTime: 0 });
      const found = validateCart(items, fresh);
      setIssues(found);
      if (found.length) {
        toast.error("Please review your bag", { description: found.map((i) => `${i.name} (${i.size}) ${i.message}`).join(" · ") });
        return;
      }
      const url = buildWhatsAppUrl(settings.whatsappNumber, buildOrderMessage(items, settings.brandName));
      if (!url) {
        toast.error("WhatsApp ordering isn't set up yet. Please try again later.");
        return;
      }
      window.open(url, "_blank", "noopener,noreferrer");
      toast("WhatsApp is opening", {
        description: "Press Send in WhatsApp to share your order. Your order is confirmed only when we reply.",
        duration: 8000,
      });
    } catch {
      toast.error("We couldn't check stock right now. Please try again.");
    } finally {
      setChecking(false);
    }
  }

  if (!ready) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center" role="status">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
        <span className="sr-only">Loading your bag</span>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <p className="eyebrow">Shopping bag</p>
      <h1 className="mt-3 text-3xl text-foreground sm:text-4xl">Your Bag {count > 0 && <span className="font-serif text-2xl italic text-muted-foreground">({count} item{count === 1 ? "" : "s"})</span>}</h1>

      {!items.length ? (
        <div className="mt-12">
          <EmptyState
            icon={<ShoppingBag className="h-6 w-6" strokeWidth={1.4} />}
            title="Your bag is empty"
            description="Discover our Combo, Jeans and Tops collections and add your favourites."
            action={<Button asChild variant="luxe" size="xl"><Link to="/products">Start shopping</Link></Button>}
          />
        </div>
      ) : (
        <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_360px]">
          <ul className="divide-y divide-border border-y border-border">
            {items.map((item) => {
              const key = cartKey(item.productId, item.size);
              const product = productById.get(item.productId);
              const stock = product ? stockFor(product, item.size) : item.quantity;
              const issue = issues.find((i) => i.key === key);
              return (
                <li key={key} className="flex gap-4 py-5">
                  <Link to="/product/$id" params={{ id: item.productId }} className="h-32 w-24 shrink-0 overflow-hidden rounded-sm border border-border bg-muted sm:h-36 sm:w-28">
                    {item.image && <img src={item.image} alt={item.name} loading="lazy" className="h-full w-full object-cover" />}
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <Link to="/product/$id" params={{ id: item.productId }} className="line-clamp-2 font-display text-sm tracking-[0.08em] text-foreground hover:text-primary sm:text-base">{item.name}</Link>
                        <p className="mt-1 text-xs text-muted-foreground">ID {item.code} · Size <span className="text-foreground">{item.size}</span></p>
                        {(item.modelName || item.modelNumber) && (
                          <p className="text-xs text-muted-foreground">Model {[item.modelName, item.modelNumber].filter(Boolean).join(" – ")}</p>
                        )}
                      </div>
                      <button type="button" onClick={() => { removeItem(item.productId, item.size); toast(`${item.name} (${item.size}) removed`); }} aria-label={`Remove ${item.name} size ${item.size}`} className="shrink-0 p-1 text-muted-foreground hover:text-destructive">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-3">
                      <div className="inline-flex items-center border border-border">
                        <button type="button" aria-label="Decrease quantity" disabled={item.quantity <= 1} onClick={() => setQuantity(item.productId, item.size, item.quantity - 1)} className="flex h-9 w-9 items-center justify-center hover:text-primary disabled:opacity-40"><Minus className="h-3.5 w-3.5" /></button>
                        <span className="w-9 text-center text-sm">{item.quantity}</span>
                        <button type="button" aria-label="Increase quantity" disabled={item.quantity >= stock} onClick={() => setQuantity(item.productId, item.size, item.quantity + 1)} className="flex h-9 w-9 items-center justify-center hover:text-primary disabled:opacity-40"><Plus className="h-3.5 w-3.5" /></button>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-muted-foreground">{formatINR(item.price)} each</p>
                        <p className="font-serif text-xl text-primary">{formatINR(item.price * item.quantity)}</p>
                      </div>
                    </div>
                    {issue && <p className="mt-2 text-xs text-destructive">{item.name} ({item.size}) {issue.message}. Please update or remove it.</p>}
                  </div>
                </li>
              );
            })}
          </ul>

          <aside className="h-fit rounded-sm border border-border bg-card p-6 lg:sticky lg:top-28">
            <p className="eyebrow">Order summary</p>
            <dl className="mt-5 space-y-3 text-sm">
              <div className="flex justify-between"><dt className="text-muted-foreground">Items</dt><dd>{count}</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">Delivery</dt><dd className="text-muted-foreground">Confirmed on WhatsApp</dd></div>
            </dl>
            <div className="gold-rule my-5" />
            <div className="flex items-baseline justify-between">
              <span className="font-display tracking-[0.12em]">Total</span>
              <span className="font-serif text-3xl text-primary">{formatINR(total)}</span>
            </div>
            <Button variant="whatsapp" size="xl" className="mt-6 w-full" onClick={proceed} disabled={checking}>
              {checking ? <Loader2 className="animate-spin" /> : <WhatsAppIcon />} Proceed to WhatsApp Order
            </Button>
            <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
              We'll open WhatsApp with your order ready to send. Your order is confirmed once our team replies with availability and delivery details.
            </p>
            <div className="mt-5 flex justify-between text-xs">
              <Link to="/products" className="text-primary hover:underline">Continue shopping</Link>
              <button type="button" onClick={() => { clear(); setIssues([]); toast("Bag cleared"); }} className="text-muted-foreground hover:text-destructive">Clear bag</button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
