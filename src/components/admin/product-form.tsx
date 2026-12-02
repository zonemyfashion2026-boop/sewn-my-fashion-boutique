import type * as React from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useRef, useState, type FormEvent } from "react";
import { ImagePlus, Loader2, Plus, Save, Star, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { BUNDLE_PLANS, subcategoriesFor } from "@/lib/taxonomy";
import { CATEGORIES } from "@/lib/categories";
import { compressImage } from "@/lib/image-compress";
import { productInputSchema } from "@/lib/product-schema";
import { nextProductCode } from "@/lib/product-utils";
import { saveProduct, uploadImage } from "@/lib/store.functions";
import type { CategorySlug, SubcategorySlug, Product, ProductSize } from "@/lib/types";
import { cn } from "@/lib/utils";

type FormImage =
  | { key: string; kind: "remote"; url: string }
  | { key: string; kind: "local"; preview: string; base64: string; extension: "webp" | "jpg"; name: string; kb: number };

const DEFAULT_SIZES = ["XS", "S", "M", "L", "XL", "XXL"];
const MAX_IMAGES = 10;

let keySeq = 0;
const newKey = () => `img-${Date.now()}-${keySeq++}`;

export function ProductForm({ product, allProducts }: { product?: Product; allProducts: Product[] }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const upload = useServerFn(uploadImage);
  const save = useServerFn(saveProduct);
  const fileInput = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(product?.name ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [price, setPrice] = useState(product ? String(product.price) : "");
  const [category, setCategory] = useState<CategorySlug>(product?.category ?? "tops");
  const [subcategory, setSubcategory] = useState<SubcategorySlug | "">(product?.subcategory ?? "");
  const [modelName, setModelName] = useState(product?.modelName ?? "");
  const [modelNumber, setModelNumber] = useState(product?.modelNumber ?? "");
  const [modelDetails, setModelDetails] = useState(product?.modelDetails ?? "");
  const [sizes, setSizes] = useState<ProductSize[]>(product?.sizes ?? DEFAULT_SIZES.map((size) => ({ size, stock: 0 })));
  const [newSize, setNewSize] = useState("");
  const [active, setActive] = useState(product?.active ?? true);
  const [featured, setFeatured] = useState(product?.featured ?? false);
  const [images, setImages] = useState<FormImage[]>(
    (product?.images ?? []).map((url) => ({ key: newKey(), kind: "remote" as const, url })),
  );
  const [compressing, setCompressing] = useState(false);
  const [saving, setSaving] = useState<string | null>(null);

  const code = product?.code ?? nextProductCode(allProducts, category);

  async function addFiles(files: FileList | null) {
    if (!files?.length) return;
    const room = MAX_IMAGES - images.length;
    if (room <= 0) return void toast.error(`You can add up to ${MAX_IMAGES} photos.`);
    const list = Array.from(files).slice(0, room);
    setCompressing(true);
    try {
      for (const file of list) {
        try {
          const c = await compressImage(file);
          setImages((prev) => [
            ...prev,
            { key: newKey(), kind: "local", preview: URL.createObjectURL(c.blob), base64: c.base64, extension: c.extension, name: file.name, kb: Math.round(c.blob.size / 1024) },
          ]);
        } catch (e) {
          toast.error(e instanceof Error ? e.message : `Couldn't add ${file.name}`);
        }
      }
    } finally {
      setCompressing(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  function removeImage(key: string) {
    setImages((prev) => {
      const img = prev.find((i) => i.key === key);
      if (img?.kind === "local") URL.revokeObjectURL(img.preview);
      return prev.filter((i) => i.key !== key);
    });
  }

  function makeCover(key: string) {
    setImages((prev) => {
      const img = prev.find((i) => i.key === key);
      return img ? [img, ...prev.filter((i) => i.key !== key)] : prev;
    });
  }

  function addSize() {
    const s = newSize.trim().toUpperCase();
    if (!s) return;
    if (sizes.some((x) => x.size.toUpperCase() === s)) return void toast.error(`Size ${s} is already listed`);
    setSizes((prev) => [...prev, { size: s, stock: 0 }]);
    setNewSize("");
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    const base = {
      id: product?.id,
      name,
      description,
      price: Number(price),
      category,
      subcategory,
      modelName,
      modelNumber,
      modelDetails,
      sizes,
      featured,
      active,
    };
    // Check everything except photos before uploading anything.
    const precheck = productInputSchema.safeParse({ ...base, images: images.length ? images.map(() => "https://example.com/x.webp") : [] });
    if (!precheck.success) return void toast.error(precheck.error.issues[0]?.message ?? "Please check the form");

    try {
      const urls: string[] = [];
      let n = 0;
      const locals = images.filter((i) => i.kind === "local").length;
      for (const img of images) {
        if (img.kind === "remote") {
          urls.push(img.url);
          continue;
        }
        n++;
        setSaving(`Uploading photo ${n} of ${locals}…`);
        const { url } = await upload({ data: { fileName: img.name, base64: img.base64, extension: img.extension, folder: "products" } });
        urls.push(url);
        // Keep the uploaded photo so a retry doesn't upload it twice.
        setImages((prev) => prev.map((p) => (p.key === img.key ? { key: p.key, kind: "remote", url } : p)));
      }
      setSaving("Saving product…");
      const saved = await save({ data: { ...base, images: urls } });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin", "products"] }),
        queryClient.invalidateQueries({ queryKey: ["products"] }),
      ]);
      toast.success(product ? "Product updated" : "Product added", { description: `${saved.name} (${saved.code}) is ${saved.active ? "now live in the shop" : "saved as inactive"}.` });
      void navigate({ to: "/admin/products" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't save the product");
    } finally {
      setSaving(null);
    }
  }

  const busy = saving !== null || compressing;

  return (
    <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[1fr_22rem]">
      <div className="space-y-6">
        <Section title="Photos" hint={`Up to ${MAX_IMAGES}. Photos are shrunk to 1200px before upload. The first photo is the cover.`}>
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
            {images.map((img, i) => (
              <div key={img.key} className="group relative aspect-[3/4] overflow-hidden rounded-sm border border-border bg-muted">
                <img src={img.kind === "remote" ? img.url : img.preview} alt={`Photo ${i + 1}`} className="h-full w-full object-cover" />
                {i === 0 && <span className="absolute left-1.5 top-1.5 bg-gold-gradient px-1.5 py-0.5 text-[0.55rem] font-semibold uppercase tracking-wider text-primary-foreground">Cover</span>}
                {img.kind === "local" && <span className="absolute bottom-1.5 left-1.5 bg-background/80 px-1.5 py-0.5 text-[0.6rem] text-foreground">{img.kb} KB · new</span>}
                <button
                  type="button"
                  onClick={() => removeImage(img.key)}
                  disabled={busy}
                  aria-label={`Delete photo ${i + 1}`}
                  className="absolute right-1.5 top-1.5 flex h-8 w-8 items-center justify-center rounded-full bg-destructive text-destructive-foreground shadow-card transition-transform hover:scale-110 disabled:opacity-50"
                >
                  <X className="h-4 w-4" />
                </button>
                {i > 0 && (
                  <button
                    type="button"
                    onClick={() => makeCover(img.key)}
                    disabled={busy}
                    aria-label={`Make photo ${i + 1} the cover`}
                    className="absolute bottom-1.5 right-1.5 flex h-8 w-8 items-center justify-center rounded-full bg-background/85 text-primary transition-transform hover:scale-110"
                  >
                    <Star className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
            {images.length < MAX_IMAGES && (
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                disabled={busy}
                className="flex aspect-[3/4] flex-col items-center justify-center gap-2 rounded-sm border border-dashed border-primary/50 text-xs uppercase tracking-wider text-primary transition-colors hover:bg-primary/5 disabled:opacity-50"
              >
                {compressing ? <Loader2 className="h-6 w-6 animate-spin" /> : <ImagePlus className="h-6 w-6" />}
                {compressing ? "Preparing…" : "Add photos"}
              </button>
            )}
          </div>
          <input ref={fileInput} type="file" accept="image/*" multiple className="hidden" onChange={(e) => addFiles(e.target.files)} aria-label="Upload product photos" />
        </Section>

        <Section title="Details">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Product name" htmlFor="p-name" className="sm:col-span-2">
              <Input id="p-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={120} required />
            </Field>
            <Field label="Price (₹)" htmlFor="p-price">
              <Input id="p-price" type="number" inputMode="decimal" min={1} step="1" value={price} onChange={(e) => setPrice(e.target.value)} required />
            </Field>
            <Field label="Category" htmlFor="p-category">
              <select
                id="p-category"
                value={category}
                onChange={(e) => { setCategory(e.target.value as CategorySlug); setSubcategory(""); }}
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.slug} value={c.slug}>{c.label}</option>
                ))}
              </select>
            </Field>
            {subcategoriesFor(category).length > 0 && <Field label="Subsection" htmlFor="p-subcategory">
              <select id="p-subcategory" value={subcategory} onChange={(e) => {
                const next = e.target.value as SubcategorySlug | "";
                setSubcategory(next);
                const plan = BUNDLE_PLANS.find((p) => p.category === category && p.slug === next);
                if (plan) { setPrice(String(plan.price)); setDescription(plan.contents); if (!name) setName(plan.label); }
              }} className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground">
                <option value="">General / uncategorized</option>
                {subcategoriesFor(category).map((s) => <option key={s.slug} value={s.slug}>{s.label}</option>)}
              </select>
            </Field>}
            <Field label="Product ID" htmlFor="p-code">
              <Input id="p-code" value={code} readOnly disabled />
              <p className="text-xs text-muted-foreground">{product ? "Fixed for this product." : "Generated automatically when saved."}</p>
            </Field>
            <Field label="Description" htmlFor="p-desc" className="sm:col-span-2">
              <Textarea id="p-desc" rows={5} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={4000} />
            </Field>
          </div>
        </Section>

        <Section title="Model information" hint="Shown on the product page and included in WhatsApp orders.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Model name" htmlFor="p-mname">
              <Input id="p-mname" placeholder="e.g. Model A" value={modelName} onChange={(e) => setModelName(e.target.value)} maxLength={120} />
            </Field>
            <Field label="Model number" htmlFor="p-mnum">
              <Input id="p-mnum" placeholder="e.g. JM-01" value={modelNumber} onChange={(e) => setModelNumber(e.target.value)} maxLength={60} />
            </Field>
            <Field label="Model details" htmlFor="p-mdet" className="sm:col-span-2">
              <Textarea id="p-mdet" rows={3} value={modelDetails} onChange={(e) => setModelDetails(e.target.value)} maxLength={2000} />
            </Field>
          </div>
        </Section>
      </div>

      <div className="space-y-6">
        <Section title="Sizes & stock" hint="Pieces available per size. 0 shows as Out of Stock.">
          <ul className="space-y-2">
            {sizes.map((s, i) => (
              <li key={s.size} className="flex items-center gap-2">
                <span className="w-14 shrink-0 text-sm font-medium text-foreground">{s.size}</span>
                <Input
                  type="number"
                  min={0}
                  inputMode="numeric"
                  aria-label={`Stock for size ${s.size}`}
                  value={s.stock}
                  onChange={(e) => {
                    const v = Math.max(0, Math.floor(Number(e.target.value) || 0));
                    setSizes((prev) => prev.map((x, j) => (j === i ? { ...x, stock: v } : x)));
                  }}
                  className="h-10"
                />
                <span className="w-10 shrink-0 text-xs text-muted-foreground">pcs</span>
                <Button type="button" variant="ghost" size="icon" aria-label={`Remove size ${s.size}`} onClick={() => setSizes((prev) => prev.filter((_, j) => j !== i))}>
                  <Trash2 className="text-destructive" />
                </Button>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex gap-2">
            <Input
              placeholder="Size, e.g. M, 32, 4Y or Free"
              value={newSize}
              maxLength={20}
              onChange={(e) => setNewSize(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addSize();
                }
              }}
              aria-label="New size"
            />
            <Button type="button" variant="luxeOutline" onClick={addSize}><Plus /> Add</Button>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">Use Free for items without a size, or age / shoe sizes as appropriate. Total: {sizes.reduce((s, x) => s + x.stock, 0)} pieces</p>
        </Section>

        <Section title="Visibility">
          <ToggleRow id="p-active" label="Active" hint="Visible in the shop" checked={active} onChange={setActive} />
          <ToggleRow id="p-featured" label="Featured" hint="Shown on the home page" checked={featured} onChange={setFeatured} />
        </Section>

        <div className="sticky bottom-20 z-10 sm:bottom-4">
          <Button type="submit" variant="luxe" size="xl" className="w-full" disabled={busy}>
            {saving ? <Loader2 className="animate-spin" /> : <Save />} {saving ?? (product ? "Save changes" : "Save product")}
          </Button>
        </div>
      </div>
    </form>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-sm border border-border bg-card p-5">
      <h2 className="font-display text-sm tracking-[0.15em] text-primary">{title}</h2>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Field({ label, htmlFor, className, children }: { label: string; htmlFor: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
    </div>
  );
}

function ToggleRow({ id, label, hint, checked, onChange }: { id: string; label: string; hint: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2">
      <div>
        <Label htmlFor={id}>{label}</Label>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
    </div>
  );
}
