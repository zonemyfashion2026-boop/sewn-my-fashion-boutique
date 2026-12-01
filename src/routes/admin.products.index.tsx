import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useMemo, useState } from "react";
import { Boxes, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { adminProductsQuery, totalStock } from "@/lib/catalog";
import { loadAdminProducts } from "@/lib/admin-loader";
import { subcategoriesFor } from "@/lib/taxonomy";
import { CATEGORIES } from "@/lib/categories";
import { formatINR } from "@/lib/format";
import { deleteProduct, saveProduct, setProductBooked, updateStock } from "@/lib/store.functions";
import type { CategorySlug, Product, ProductSize } from "@/lib/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/products/")({
  loader: ({ context }) => loadAdminProducts(context.queryClient),
  head: () => ({ meta: [{ title: "Products — Zone My Fashion Admin" }, { name: "description", content: "Manage products, categories, subsections and size-wise stock." }, { property: "og:title", content: "Products — Zone My Fashion Admin" }, { property: "og:description", content: "Manage products, categories, subsections and size-wise stock." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: ManageProducts,
});

function ManageProducts() {
  const { data: products } = useSuspenseQuery(adminProductsQuery);
  const queryClient = useQueryClient();
  const remove = useServerFn(deleteProduct);
  const save = useServerFn(saveProduct);
  const setBooked = useServerFn(setProductBooked);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<CategorySlug | "all">("all");
  const [sub, setSub] = useState("");
  const [size, setSize] = useState("");
  const [toDelete, setToDelete] = useState<Product | null>(null);
  const [stockFor, setStockFor] = useState<Product | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return products.filter(
      (p) => (cat === "all" || p.category === cat) && (!sub || p.subcategory === sub) && (!size || p.sizes.some((s) => s.size === size)) && (!term || `${p.name} ${p.code} ${p.modelName} ${p.modelNumber}`.toLowerCase().includes(term)),
    );
  }, [products, q, cat, sub, size]);

  async function refresh() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["admin", "products"] }),
      queryClient.invalidateQueries({ queryKey: ["products"] }),
    ]);
  }

  async function confirmDelete() {
    if (!toDelete) return;
    setBusy(toDelete.id);
    try {
      await remove({ data: { id: toDelete.id } });
      await refresh();
      toast.success(`${toDelete.name} deleted`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't delete the product");
    } finally {
      setBusy(null);
      setToDelete(null);
    }
  }

  async function toggleActive(p: Product) {
    setBusy(p.id);
    try {
      const { createdAt: _c, code: _code, ...rest } = p;
      await save({ data: { ...rest, active: !p.active } });
      await refresh();
      toast.success(`${p.name} is now ${p.active ? "hidden from" : "live in"} the shop`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't update the product");
    } finally {
      setBusy(null);
    }
  }

  async function toggleBooked(p: Product) {
    setBusy(p.id);
    try {
      await setBooked({ data: { id: p.id, booked: !p.booked } });
      await refresh();
      toast.success(p.booked ? `${p.name} is available in the shop again` : `${p.name} marked as booked and hidden from the shop`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't update the product");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">{products.length} product{products.length === 1 ? "" : "s"}</p>
          <h1 className="mt-2 text-2xl text-foreground sm:text-3xl">Manage products</h1>
        </div>
        <Button asChild variant="luxe" size="lg"><Link to="/admin/products/new"><Plus /> Add product</Link></Button>
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <Input placeholder="Search by name, ID or model" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search products" className="h-10 sm:max-w-xs" />
        <div className="flex flex-wrap gap-2">
          {(["all", ...CATEGORIES.map((c) => c.slug)] as const).map((c) => (
            <Button
              key={c}
              type="button"
              variant="outline" size="sm" onClick={() => { setCat(c); setSub(""); }}
              className={cn("border px-4 py-2 text-xs uppercase tracking-[0.15em]", cat === c ? "border-primary text-primary" : "border-border text-muted-foreground")}
            >
              {c === "all" ? "All" : CATEGORIES.find((x) => x.slug === c)?.label}
            </Button>
          ))}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-3">
        {subcategoriesFor(cat).length > 0 && <select aria-label="Filter subsection" value={sub} onChange={(e) => setSub(e.target.value)} className="h-10 rounded-md border border-input bg-background px-3 text-sm text-foreground">
          <option value="">All subsections</option>{subcategoriesFor(cat).map((s) => <option key={s.slug} value={s.slug}>{s.label}</option>)}
        </select>}
        <select aria-label="Filter size" value={size} onChange={(e) => setSize(e.target.value)} className="h-10 rounded-md border border-input bg-background px-3 text-sm text-foreground">
          <option value="">All sizes</option>{[...new Set(products.flatMap((p) => p.sizes.map((s) => s.size)))].sort().map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {list.length === 0 ? (
        <div className="mt-10 rounded-sm border border-dashed border-border p-10 text-center text-muted-foreground">
          {products.length === 0 ? "No products yet. Add your first product to start selling." : "No products match your search."}
        </div>
      ) : (
        <ul className="mt-6 space-y-3">
          {list.map((p) => (
            <li key={p.id} className="flex flex-col gap-3 rounded-sm border border-border bg-card p-3 sm:flex-row sm:items-center">
              <div className="flex flex-1 items-center gap-3">
                {p.images[0] ? <img src={p.images[0]} alt="" loading="lazy" className="h-16 w-14 rounded-sm object-cover" /> : <div className="h-16 w-14 rounded-sm bg-muted" />}
                <div className="min-w-0">
                  <p className="truncate text-sm text-foreground">{p.name}</p>
                  <p className="text-xs text-muted-foreground">{p.code} · {CATEGORIES.find((c) => c.slug === p.category)?.label}{p.subcategory ? ` / ${subcategoriesFor(p.category).find((s) => s.slug === p.subcategory)?.label ?? p.subcategory}` : ""} · {formatINR(p.price)}</p>
                  <p className="text-xs text-muted-foreground">{totalStock(p)} pcs · {p.active ? "Active" : "Inactive"}{p.featured ? " · Featured" : ""}</p>
                  {p.booked && (
                    <p className="mt-1 inline-block border border-warning/60 px-1.5 py-0.5 text-[0.6rem] uppercase tracking-[0.15em] text-warning">
                      Booked{p.bookedAt ? ` · ${new Date(p.bookedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}` : ""} · hidden from shop
                    </p>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" onClick={() => setStockFor(p)}><Boxes /> Stock</Button>
                <Button variant="outline" size="sm" disabled={busy === p.id} onClick={() => toggleActive(p)}>
                  {busy === p.id ? <Loader2 className="animate-spin" /> : null}{p.active ? "Deactivate" : "Activate"}
                </Button>
                <Button variant="outline" size="sm" disabled={busy === p.id} onClick={() => toggleBooked(p)}>
                  {p.booked ? "Make available" : "Mark booked"}
                </Button>
                <Button asChild variant="outline" size="sm"><Link to="/admin/products/$id" params={{ id: p.id }}><Pencil /> Edit</Link></Button>
                <Button variant="destructive" size="sm" disabled={busy === p.id} onClick={() => setToDelete(p)} aria-label={`Delete ${p.name}`}><Trash2 /></Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <AlertDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {toDelete?.name}?</AlertDialogTitle>
            <AlertDialogDescription>This removes the product and its photos from the shop. It can't be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {stockFor && <StockDialog product={stockFor} onClose={() => setStockFor(null)} onSaved={refresh} />}
    </div>
  );
}

function StockDialog({ product, onClose, onSaved }: { product: Product; onClose: () => void; onSaved: () => Promise<void> }) {
  const update = useServerFn(updateStock);
  const [sizes, setSizes] = useState<ProductSize[]>(product.sizes);
  const [sold, setSold] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  async function submit() {
    const next = sizes.map((s) => ({ ...s, stock: Math.max(0, s.stock - Math.max(0, Math.floor(Number(sold[s.size]) || 0))) }));
    setSaving(true);
    try {
      await update({ data: { id: product.id, sizes: next } });
      await onSaved();
      toast.success("Stock updated");
      onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't update stock");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Stock — {product.name}</DialogTitle>
          <DialogDescription>Set pieces in stock, or enter pieces sold from a confirmed WhatsApp order to subtract them.</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-[3rem_1fr_1fr] items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground">
          <span>Size</span><span>In stock</span><span>Sold</span>
        </div>
        {sizes.map((s, i) => (
          <div key={s.size} className="grid grid-cols-[3rem_1fr_1fr] items-center gap-2">
            <span className="text-sm font-medium">{s.size}</span>
            <Input type="number" min={0} aria-label={`Stock for ${s.size}`} value={s.stock} onChange={(e) => setSizes((prev) => prev.map((x, j) => (j === i ? { ...x, stock: Math.max(0, Math.floor(Number(e.target.value) || 0)) } : x)))} />
            <Input type="number" min={0} aria-label={`Sold in ${s.size}`} placeholder="0" value={sold[s.size] ?? ""} onChange={(e) => setSold((prev) => ({ ...prev, [s.size]: e.target.value }))} />
          </div>
        ))}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button variant="luxe" onClick={submit} disabled={saving}>{saving && <Loader2 className="animate-spin" />} Save stock</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
