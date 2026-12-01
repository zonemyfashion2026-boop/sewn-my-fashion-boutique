import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { AlertTriangle, Layers, PackageX, Plus, Shirt, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { adminProductsQuery, totalStock } from "@/lib/catalog";
import { loadAdminProducts } from "@/lib/admin-loader";
import { CATEGORIES } from "@/lib/categories";
import { subcategoriesFor } from "@/lib/taxonomy";
import { stockLevel } from "@/lib/product-utils";
import type { Product } from "@/lib/types";

export const Route = createFileRoute("/admin/")({
  loader: ({ context }) => loadAdminProducts(context.queryClient),
  head: () => ({ meta: [{ title: "Dashboard — Zone My Fashion Admin" }, { name: "description", content: "Overview of product collections, size-wise stock and availability." }, { property: "og:title", content: "Dashboard — Zone My Fashion Admin" }, { property: "og:description", content: "Overview of product collections, size-wise stock and availability." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: Dashboard,
});

function Dashboard() {
  const { data: products } = useSuspenseQuery(adminProductsQuery);
  const low = products.filter((p) => stockLevel(p) === "low");
  const out = products.filter((p) => stockLevel(p) === "out");
  const count = (c: Product["category"]) => products.filter((p) => p.category === c).length;

  const stats = [
    { label: "Total products", value: products.length, icon: ShoppingBag },
    ...CATEGORIES.flatMap((c) => [
      { label: c.label, value: count(c.slug), icon: Layers },
      ...subcategoriesFor(c.slug).map((sub) => ({ label: `${c.label} · ${sub.label}`, value: products.filter((p) => p.category === c.slug && p.subcategory === sub.slug).length, icon: Shirt })),
    ]),
    { label: "Low stock", value: low.length, icon: AlertTriangle, tone: "text-warning" },
    { label: "Out of stock", value: out.length, icon: PackageX, tone: "text-destructive" },
  ];

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Overview</p>
          <h1 className="mt-2 text-2xl text-foreground sm:text-3xl">Dashboard</h1>
        </div>
        <Button asChild variant="luxe" size="lg"><Link to="/admin/products/new"><Plus /> Add product</Link></Button>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {stats.map((s) => (
          <div key={s.label} className="rounded-sm border border-border bg-card p-4">
            <s.icon className={`h-5 w-5 ${s.tone ?? "text-primary"}`} />
            <p className="mt-3 font-serif text-3xl text-foreground">{s.value}</p>
            <p className="mt-1 text-[0.65rem] uppercase tracking-[0.18em] text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <StockList title="Out of stock" empty="Every product has stock." items={out} />
        <StockList title="Low stock (3 or fewer pieces)" empty="No products are running low." items={low} />
      </div>

      <div className="mt-8 rounded-sm border border-border bg-card p-5 text-sm text-muted-foreground">
        <p className="font-display text-xs tracking-[0.15em] text-primary">After a WhatsApp order is confirmed</p>
        <p className="mt-2">Opening WhatsApp doesn't change stock. Once you confirm an order with the customer, go to <Link to="/admin/products" className="text-primary underline">Products</Link> and use <strong>Stock</strong> on that product to reduce the pieces sold.</p>
      </div>
    </div>
  );
}

function StockList({ title, empty, items }: { title: string; empty: string; items: Product[] }) {
  return (
    <section className="rounded-sm border border-border bg-card p-5">
      <h2 className="font-display text-sm tracking-[0.15em] text-primary">{title}</h2>
      {items.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul className="mt-3 divide-y divide-border">
          {items.map((p) => (
            <li key={p.id}>
              <Link to="/admin/products/$id" params={{ id: p.id }} className="flex items-center gap-3 py-2.5 hover:text-primary">
                {p.images[0] ? <img src={p.images[0]} alt="" className="h-12 w-10 rounded-sm object-cover" /> : <div className="h-12 w-10 rounded-sm bg-muted" />}
                <span className="flex-1 truncate text-sm">{p.name} <span className="text-muted-foreground">· {p.code}</span></span>
                <span className="text-xs text-muted-foreground">{totalStock(p)} pcs</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
