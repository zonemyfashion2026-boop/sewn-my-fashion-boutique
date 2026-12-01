import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProductForm } from "@/components/admin/product-form";
import { adminProductsQuery } from "@/lib/catalog";
import { loadAdminProducts } from "@/lib/admin-loader";

export const Route = createFileRoute("/admin/products/$id")({
  loader: ({ context }) => loadAdminProducts(context.queryClient),
  head: () => ({ meta: [{ title: "Edit Product — Zone My Fashion Admin" }, { name: "description", content: "Update product details, category, subsection and size-wise stock." }, { property: "og:title", content: "Edit Product — Zone My Fashion Admin" }, { property: "og:description", content: "Update product details, category, subsection and size-wise stock." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: EditProduct,
});

function EditProduct() {
  const { id } = Route.useParams();
  const { data: products } = useSuspenseQuery(adminProductsQuery);
  const product = products.find((p) => p.id === id);
  return (
    <div>
      <Link to="/admin/products" className="inline-flex items-center gap-1 text-xs uppercase tracking-[0.2em] text-muted-foreground hover:text-primary"><ChevronLeft className="h-4 w-4" /> Products</Link>
      {product ? (
        <>
          <h1 className="mb-6 mt-3 text-2xl text-foreground sm:text-3xl">Edit {product.name}</h1>
          <ProductForm key={product.id} product={product} allProducts={products} />
        </>
      ) : (
        <div className="py-20 text-center">
          <h1 className="text-2xl text-foreground">Product not found</h1>
          <p className="mt-2 text-muted-foreground">It may have been deleted.</p>
          <Button asChild variant="luxe" size="lg" className="mt-6"><Link to="/admin/products">Back to products</Link></Button>
        </div>
      )}
    </div>
  );
}
