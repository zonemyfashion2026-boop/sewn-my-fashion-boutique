import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ChevronLeft } from "lucide-react";
import { ProductForm } from "@/components/admin/product-form";
import { adminProductsQuery } from "@/lib/catalog";
import { loadAdminProducts } from "@/lib/admin-loader";

export const Route = createFileRoute("/admin/products/new")({
  loader: ({ context }) => loadAdminProducts(context.queryClient),
  head: () => ({ meta: [{ title: "Add Product — Zone My Fashion Admin" }, { name: "description", content: "Add a product with its category, subsection, images and size-wise stock." }, { property: "og:title", content: "Add Product — Zone My Fashion Admin" }, { property: "og:description", content: "Add a product with its category, subsection, images and size-wise stock." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: NewProduct,
});

function NewProduct() {
  const { data: products } = useSuspenseQuery(adminProductsQuery);
  return (
    <div>
      <Link to="/admin/products" className="inline-flex items-center gap-1 text-xs uppercase tracking-[0.2em] text-muted-foreground hover:text-primary"><ChevronLeft className="h-4 w-4" /> Products</Link>
      <h1 className="mb-6 mt-3 text-2xl text-foreground sm:text-3xl">Add product</h1>
      <ProductForm allProducts={products} />
    </div>
  );
}
