import { Link } from "@tanstack/react-router";
import { ShoppingBag } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { BookNowButton } from "@/components/site/book-now";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useCart } from "@/lib/cart";
import { totalStock } from "@/lib/catalog";
import { formatINR } from "@/lib/format";
import type { Product } from "@/lib/types";
import { cn } from "@/lib/utils";

export function StockBadge({ stock }: { stock: number }) {
  if (stock <= 0) return <span className="text-xs font-medium uppercase tracking-wider text-destructive">Out of stock</span>;
  if (stock <= 3) return <span className="text-xs font-medium uppercase tracking-wider text-warning">Only {stock} left</span>;
  return <span className="text-xs font-medium uppercase tracking-wider text-success">In stock</span>;
}

export function ProductCard({ product }: { product: Product }) {
  const { addItem } = useCart();
  const [open, setOpen] = useState(false);
  const stock = totalStock(product);
  const image = product.images[0] ?? null;

  function add(size: string) {
    const sizeStock = product.sizes.find((s) => s.size === size)?.stock ?? 0;
    const qty = addItem(
      {
        productId: product.id,
        code: product.code,
        name: product.name,
        image,
        price: product.price,
        size,
        modelName: product.modelName,
        modelNumber: product.modelNumber,
        quantity: 1,
      },
      sizeStock,
    );
    setOpen(false);
    if (qty === 0) toast.error(`Size ${size} is out of stock`);
    else toast.success(`${product.name} (${size}) added to your bag`, { description: `Quantity in bag: ${qty}` });
  }

  return (
    <article className="group flex flex-col overflow-hidden rounded-sm border border-border bg-card shadow-card transition-all duration-500 hover:-translate-y-1 hover:border-primary/50">
      <Link to="/product/$id" params={{ id: product.id }} className="relative block aspect-[3/4] overflow-hidden bg-muted">
        {image ? (
          <img src={image} alt={product.name} loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
        ) : (
          <div className="flex h-full items-center justify-center font-display text-sm text-muted-foreground">No image</div>
        )}
        {product.featured && (
          <span className="absolute left-3 top-3 bg-gold-gradient px-2.5 py-1 text-[0.6rem] font-semibold uppercase tracking-[0.2em] text-primary-foreground">Featured</span>
        )}
      </Link>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="line-clamp-1 font-display text-sm tracking-[0.08em] text-foreground sm:text-base">{product.name}</h3>
        <div className="mt-1 flex items-center justify-between gap-2">
          <p className="font-serif text-xl text-primary">{formatINR(product.price)}</p>
          <StockBadge stock={stock} />
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5" aria-label="Available sizes">
          {product.sizes.map((s) => (
            <span
              key={s.size}
              className={cn(
                "min-w-8 border px-1.5 py-0.5 text-center text-[0.65rem] tracking-wider",
                s.stock > 0 ? "border-border text-foreground" : "border-border/40 text-muted-foreground line-through",
              )}
            >
              {s.size}
            </span>
          ))}
        </div>
        <div className="mt-auto grid grid-cols-1 gap-2 pt-4 sm:grid-cols-2">
          <Button asChild variant="luxeOutline" size="sm" className="h-10 min-w-0 px-2 text-[0.6rem] tracking-[0.12em] sm:tracking-[0.16em]">
            <Link to="/product/$id" params={{ id: product.id }}>View Details</Link>
          </Button>
          <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
              <Button variant="luxe" size="sm" className="h-10 min-w-0 gap-1.5 px-2 text-[0.6rem] tracking-[0.12em] sm:tracking-[0.16em]" disabled={stock <= 0}>
                <ShoppingBag className="max-[359px]:hidden" /> {stock <= 0 ? "Sold out" : "Add to Cart"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-60 border-border bg-popover" align="end">
              <p className="eyebrow">Choose your size</p>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {product.sizes.map((s) => (
                  <button
                    key={s.size}
                    type="button"
                    disabled={s.stock <= 0}
                    onClick={() => add(s.size)}
                    className="flex flex-col items-center border border-border py-2 text-sm transition-colors hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {s.size}
                    <span className="text-[0.6rem] text-muted-foreground">{s.stock > 0 ? `${s.stock} left` : "Out"}</span>
                  </button>
                ))}
              </div>
            </PopoverContent>
          </Popover>
          <BookNowButton product={product} disabled={stock <= 0} className="h-10 px-2 text-[0.6rem] tracking-[0.12em] sm:col-span-2 sm:tracking-[0.16em]" />
        </div>
      </div>
    </article>
  );
}

export function ProductGrid({ products }: { products: Product[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
      {products.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </div>
  );
}
