import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ChevronLeft, Minus, Plus, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { StockBadge } from "@/components/site/product-card";
import { BookNowButton } from "@/components/site/book-now";
import { WhatsAppIcon } from "@/components/site/icons";
import { useCart } from "@/lib/cart";
import { getCategory } from "@/lib/categories";
import { productQuery, settingsQuery, totalStock } from "@/lib/catalog";
import { formatINR } from "@/lib/format";
import { buildOrderMessage, buildWhatsAppUrl, clampQuantity, validateCart, type CartItem } from "@/lib/order";
import { productsQuery } from "@/lib/catalog";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/product/$id")({
  loader: async ({ context, params }) => {
    const product = await context.queryClient.ensureQueryData(productQuery(params.id));
    if (!product) throw notFound();
    return { name: product.name, description: product.description, image: product.images[0] ?? null };
  },
  head: ({ loaderData }) => {
    const title = loaderData ? `${loaderData.name} — Zone My Fashion` : "Product unavailable — Zone My Fashion";
    const description = loaderData?.description.slice(0, 155) || "Shop premium women's fashion at Zone My Fashion.";
    const meta = [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "product" },
      { name: "twitter:card", content: "summary_large_image" },
    ];
    const img = loaderData?.image;
    if (img && img.startsWith("https://")) {
      meta.push({ property: "og:image", content: img }, { name: "twitter:image", content: img });
    }
    if (!loaderData) meta.push({ name: "robots", content: "noindex" });
    return { meta };
  },
  notFoundComponent: ProductNotFound,
  component: ProductPage,
});

function ProductNotFound() {
  return (
    <div className="mx-auto max-w-md px-5 py-24 text-center">
      <p className="eyebrow">Unavailable</p>
      <h1 className="mt-4 text-3xl text-foreground">This piece isn't available</h1>
      <p className="mt-3 font-serif text-lg italic text-muted-foreground">It may have sold out or been removed from the collection.</p>
      <Button asChild variant="luxe" size="xl" className="mt-8">
        <Link to="/products">Browse products</Link>
      </Button>
    </div>
  );
}

function ProductPage() {
  const { id } = Route.useParams();
  const { data: product } = useSuspenseQuery(productQuery(id));
  const { data: settings } = useSuspenseQuery(settingsQuery);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { addItem, items } = useCart();
  const [activeImage, setActiveImage] = useState(0);
  const firstInStock = product?.sizes.find((s) => s.stock > 0)?.size ?? null;
  const [size, setSize] = useState<string | null>(firstInStock);
  const [qty, setQty] = useState(1);

  if (!product) return <ProductNotFound />;

  const category = getCategory(product.category);
  const sizeStock = product.sizes.find((s) => s.size === size)?.stock ?? 0;
  const inBag = items.find((i) => i.productId === product.id && i.size === size)?.quantity ?? 0;
  const canAddMore = Math.max(0, sizeStock - inBag);
  const images = product.images.length ? product.images : [];

  function lineItem(): CartItem | null {
    if (!size || !product) return null;
    return {
      productId: product.id,
      code: product.code,
      name: product.name,
      image: product.images[0] ?? null,
      price: product.price,
      size,
      modelName: product.modelName,
      modelNumber: product.modelNumber,
      quantity: clampQuantity(qty, sizeStock),
    };
  }

  function handleAdd() {
    const item = lineItem();
    if (!item) return void toast.error("Please select a size");
    if (sizeStock <= 0) return void toast.error(`Size ${item.size} is out of stock`);
    const before = inBag;
    const now = addItem(item, sizeStock);
    if (now === before) return void toast.error(`You already have all ${sizeStock} available in size ${item.size}`);
    toast.success(`${product!.name} (${item.size}) added to your bag`, {
      description: now - before < item.quantity ? `Only ${sizeStock} available — your bag now has ${now}.` : `Quantity in bag: ${now}`,
    });
    setQty(1);
  }

  async function handleWhatsApp() {
    const item = lineItem();
    if (!item) return void toast.error("Please select a size");
    const fresh = await queryClient.fetchQuery({ ...productsQuery, staleTime: 0 });
    const issues = validateCart([item], fresh);
    if (issues.length) return void toast.error(`${item.name} (${item.size}) ${issues[0]!.message}`);
    const url = buildWhatsAppUrl(settings.whatsappNumber, buildOrderMessage([item], settings.brandName));
    if (!url) return void toast.error("WhatsApp ordering isn't set up yet. Please try again later.");
    window.open(url, "_blank", "noopener,noreferrer");
    toast("WhatsApp is opening", { description: "Press Send in WhatsApp to share your order. We'll reply to confirm availability and delivery." });
  }

  const hasModel = product.modelName || product.modelNumber || product.modelDetails;

  return (
    <div className="mx-auto max-w-7xl px-4 pb-10 pt-6 sm:px-6 sm:pt-10">
      <nav className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-muted-foreground" aria-label="Breadcrumb">
        <Link to="/products" className="inline-flex items-center gap-1 hover:text-primary"><ChevronLeft className="h-4 w-4" />Products</Link>
        {category && (
          <>
            <span>/</span>
            <Link to="/category/$slug" params={{ slug: category.slug }} className="hover:text-primary">{category.label}</Link>
          </>
        )}
      </nav>

      <div className="mt-6 grid gap-8 lg:grid-cols-2 lg:gap-14">
        {/* Gallery */}
        <div className="lg:sticky lg:top-28 lg:self-start">
          <div className="relative aspect-[3/4] overflow-hidden rounded-sm border border-border bg-muted">
            {images[activeImage] ? (
              <img key={images[activeImage]} src={images[activeImage]} alt={product.name} className="animate-page-in h-full w-full object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center text-muted-foreground">No image</div>
            )}
          </div>
          {images.length > 1 && (
            <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
              {images.map((src, i) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => setActiveImage(i)}
                  aria-label={`View image ${i + 1}`}
                  className={cn("h-20 w-16 shrink-0 overflow-hidden rounded-sm border-2 transition-colors sm:h-24 sm:w-20", i === activeImage ? "border-primary" : "border-transparent opacity-60 hover:opacity-100")}
                >
                  <img src={src} alt="" loading="lazy" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div>
          <p className="eyebrow">{category?.title} · {product.code}</p>
          <h1 className="mt-3 text-3xl leading-tight text-foreground sm:text-4xl">{product.name}</h1>
          <div className="mt-4 flex items-center gap-4">
            <p className="font-serif text-3xl text-primary">{formatINR(product.price)}</p>
            <StockBadge stock={totalStock(product)} />
          </div>
          <div className="gold-rule mt-6" />

          {product.description && (
            <p className="mt-6 whitespace-pre-line leading-relaxed text-foreground/85">{product.description}</p>
          )}

          {/* Sizes */}
          <div className="mt-8">
            <div className="flex items-baseline justify-between">
              <p className="eyebrow">Select size</p>
              {size && <p className="text-xs text-muted-foreground">{sizeStock > 0 ? `${sizeStock} available in ${size}` : `${size} is out of stock`}</p>}
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6" role="radiogroup" aria-label="Size">
              {product.sizes.map((s) => {
                const out = s.stock <= 0;
                const selected = s.size === size;
                return (
                  <button
                    key={s.size}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    disabled={out}
                    onClick={() => { setSize(s.size); setQty(1); }}
                    className={cn(
                      "flex flex-col items-center gap-0.5 border py-2.5 text-sm transition-all",
                      selected ? "border-primary bg-primary/10 text-primary" : "border-border hover:border-primary/60",
                      out && "cursor-not-allowed opacity-40 line-through",
                    )}
                  >
                    <span className="font-medium">{s.size}</span>
                    <span className="text-[0.6rem] uppercase tracking-wider text-muted-foreground no-underline">{out ? "Out of Stock" : `${s.stock} left`}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity */}
          <div className="mt-6">
            <p className="eyebrow">Quantity</p>
            <div className="mt-3 inline-flex items-center border border-border">
              <button type="button" aria-label="Decrease quantity" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} className="flex h-11 w-11 items-center justify-center hover:text-primary disabled:opacity-40"><Minus className="h-4 w-4" /></button>
              <span className="w-12 text-center font-medium" aria-live="polite">{qty}</span>
              <button type="button" aria-label="Increase quantity" onClick={() => setQty((q) => Math.min(Math.max(1, canAddMore), q + 1))} disabled={qty >= canAddMore} className="flex h-11 w-11 items-center justify-center hover:text-primary disabled:opacity-40"><Plus className="h-4 w-4" /></button>
            </div>
            {inBag > 0 && <p className="mt-2 text-xs text-muted-foreground">{inBag} already in your bag</p>}
          </div>

          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            <Button variant="luxe" size="xl" onClick={handleAdd} disabled={!size || canAddMore <= 0}>
              <ShoppingBag /> {size && sizeStock <= 0 ? "Out of Stock" : "Add to Cart"}
            </Button>
            <Button variant="whatsapp" size="xl" onClick={handleWhatsApp} disabled={!size || sizeStock <= 0}>
              <WhatsAppIcon /> Order via WhatsApp
            </Button>
            <BookNowButton
              product={product}
              size={size}
              buttonSize="xl"
              disabled={totalStock(product) <= 0}
              className="sm:col-span-2"
              onBooked={() => navigate({ to: "/products" })}
            />
          </div>

          {hasModel && (
            <div className="mt-10 rounded-sm border border-border bg-card p-5">
              <p className="eyebrow">Model information</p>
              <dl className="mt-4 grid grid-cols-2 gap-4 text-sm">
                {product.modelName && (<div><dt className="text-muted-foreground">Model name</dt><dd className="mt-1 text-foreground">{product.modelName}</dd></div>)}
                {product.modelNumber && (<div><dt className="text-muted-foreground">Model number</dt><dd className="mt-1 text-foreground">{product.modelNumber}</dd></div>)}
                {product.modelDetails && (<div className="col-span-2"><dt className="text-muted-foreground">Details</dt><dd className="mt-1 whitespace-pre-line text-foreground">{product.modelDetails}</dd></div>)}
              </dl>
            </div>
          )}

          <p className="mt-6 text-xs leading-relaxed text-muted-foreground">
            Orders are confirmed personally on WhatsApp. Opening WhatsApp does not reserve stock — we'll confirm availability and delivery when we reply.
          </p>
        </div>
      </div>
    </div>
  );
}
