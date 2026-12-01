import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ProductGrid } from "./product-card";
import { CATEGORIES } from "@/lib/categories";
import { availableSizes, matchesSize, subcategoriesFor } from "@/lib/taxonomy";
import type { CategorySlug, Product } from "@/lib/types";

export function ProductBrowser({ products, category: fixedCategory }: { products: Product[]; category?: CategorySlug }) {
  const [size, setSize] = useState("");
  const [category, setCategory] = useState<CategorySlug | "all">(fixedCategory ?? "all");
  const [sub, setSub] = useState("");
  const selectedCategory = fixedCategory ?? category;
  const sizes = availableSizes(products);
  const validSize = sizes.includes(size) ? size : "";
  const subsections = subcategoriesFor(selectedCategory);
  const validSub = subsections.some((s) => s.slug === sub) ? sub : "";
  const list = products.filter((p) => matchesSize(p, validSize) && (selectedCategory === "all" || p.category === selectedCategory) && (!validSub || p.subcategory === validSub));
  return (
    <div>
      <fieldset className="border-b border-border pb-5">
        <legend className="eyebrow mb-3">Select your size</legend>
        <div className="flex flex-wrap gap-2">
          {sizes.map((s) => <Button key={s} variant={validSize === s ? "luxe" : "outline"} size="sm" aria-pressed={validSize === s} onClick={() => setSize(s)}>{s}</Button>)}
        </div>
        {!sizes.length && <p className="text-sm text-muted-foreground">No sizes are currently in stock.</p>}
      </fieldset>
      {!fixedCategory && <nav aria-label="Product categories" className="mt-5 flex flex-wrap gap-2">
        <Button size="sm" variant={selectedCategory === "all" ? "luxe" : "outline"} onClick={() => { setCategory("all"); setSub(""); }}>All</Button>
        {CATEGORIES.map((c) => <Button key={c.slug} size="sm" variant={selectedCategory === c.slug ? "luxe" : "outline"} onClick={() => { setCategory(c.slug); setSub(""); }}>{c.label}</Button>)}
      </nav>}
      {subsections.length > 0 && <nav aria-label="Subsections" className="mt-4 flex flex-wrap gap-2">
        <Button size="sm" variant={!validSub ? "luxeOutline" : "ghost"} onClick={() => setSub("")}>All {CATEGORIES.find((c) => c.slug === selectedCategory)?.label}</Button>
        {subsections.map((s) => <Button key={s.slug} size="sm" variant={validSub === s.slug ? "luxeOutline" : "ghost"} onClick={() => setSub(s.slug)}>{s.label}</Button>)}
      </nav>}
      <div className="mt-6" aria-live="polite">
        {!validSize ? <p className="py-6 text-sm text-muted-foreground">Select a size to see available products.</p> : list.length ? <ProductGrid products={list} size={validSize} /> : <p className="py-6 text-sm text-muted-foreground">No products are available in size {validSize} in this selection.</p>}
      </div>
    </div>
  );
}