import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ProductGrid } from "./product-card";
import { CATEGORIES } from "@/lib/categories";
import { BUNDLE_PLANS, availableSizes, matchesSize, subcategoriesFor } from "@/lib/taxonomy";
import { CategoryArt } from "./category-art";
import type { CategorySlug, Product } from "@/lib/types";

export function ProductBrowser({ products, category: fixedCategory }: { products: Product[]; category?: CategorySlug }) {
  const [size, setSize] = useState("");
  const [category, setCategory] = useState<CategorySlug | "">(fixedCategory ?? "");
  const [sub, setSub] = useState("");
  const selectedCategory = fixedCategory ?? category;
  const categoryProducts = products.filter((p) => p.category === selectedCategory);
  const sizes = availableSizes(categoryProducts);
  const validSize = sizes.includes(size) ? size : "";
  const subsections = subcategoriesFor(selectedCategory);
  const validSub = subsections.some((s) => s.slug === sub) ? sub : "";
  const list = categoryProducts.filter((p) => matchesSize(p, validSize) && (!validSub || p.subcategory === validSub));
  const plans = BUNDLE_PLANS.filter((p) => p.category === selectedCategory);
  return (
    <div>
      {!fixedCategory && <nav aria-label="Product categories" className="mb-6 grid grid-cols-3 gap-4 sm:grid-cols-5 lg:grid-cols-9">
        {CATEGORIES.map((c) => <Button key={c.slug} variant="ghost" className="h-auto min-w-0 flex-col gap-2 whitespace-normal p-0 text-center" aria-pressed={selectedCategory === c.slug} onClick={() => { setCategory(c.slug); setSub(""); setSize(""); }}>
          <span className={`aspect-square w-20 overflow-hidden rounded-full border p-1 ${selectedCategory === c.slug ? "border-primary ring-2 ring-ring" : "border-border"}`}><CategoryArt category={c} className="h-full w-full rounded-full" /></span>
          <span className="min-h-10 text-sm font-normal leading-5 tracking-normal">{c.label}</span>
        </Button>)}
      </nav>}
      {selectedCategory && <>
      <fieldset className="border-b border-border pb-5">
        <legend className="eyebrow mb-3">Select your size</legend>
        <div className="flex flex-wrap gap-2">
          {sizes.map((s) => <Button key={s} variant={validSize === s ? "luxe" : "outline"} size="sm" aria-pressed={validSize === s} onClick={() => setSize(s)}>{s}</Button>)}
        </div>
        {!sizes.length && <p className="text-sm text-muted-foreground">No sizes are currently in stock.</p>}
      </fieldset>
      {subsections.length > 0 && <nav aria-label="Subsections" className="mt-4 flex flex-wrap gap-2">
        <Button size="sm" variant={!validSub ? "luxeOutline" : "ghost"} onClick={() => setSub("")}>All {CATEGORIES.find((c) => c.slug === selectedCategory)?.label}</Button>
        {subsections.map((s) => <Button key={s.slug} size="sm" variant={validSub === s.slug ? "luxeOutline" : "ghost"} onClick={() => setSub(s.slug)}>{s.label}</Button>)}
      </nav>}
      {plans.length > 0 && <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-label="Collection bundles">
        {plans.filter((p) => !validSub || p.slug === validSub).map((p) => <li key={p.slug} className="border border-border bg-card p-4">
          <p className="text-sm text-primary">{p.label} · ₹{p.price.toLocaleString("en-IN")}</p>
          <p className="mt-2 text-sm text-foreground">{p.contents}</p>
        </li>)}
      </ul>}
      <div className="mt-6" aria-live="polite">
        {!validSize ? <p className="py-6 text-sm text-muted-foreground">Select a size to see available products.</p> : list.length ? <ProductGrid products={list} size={validSize} /> : <p className="py-6 text-sm text-muted-foreground">No products are available in size {validSize} in this selection.</p>}
      </div>
      </>}
    </div>
  );
}