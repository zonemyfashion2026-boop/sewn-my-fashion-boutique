import { createFileRoute, Link } from "@tanstack/react-router";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Admin Panel — Zone My Fashion" },
      { name: "description", content: "Store management for Zone My Fashion." },
      { property: "og:title", content: "Admin Panel — Zone My Fashion" },
      { property: "og:description", content: "Store management." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminPage,
});

function AdminPage() {
  return (
    <div className="mx-auto max-w-md px-5 py-24 text-center">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-primary/40 text-primary">
        <ShieldCheck className="h-7 w-7" strokeWidth={1.4} />
      </div>
      <h1 className="mt-6 text-3xl text-foreground">Admin Panel</h1>
      <p className="mt-4 font-serif text-lg italic text-muted-foreground">
        Secure admin sign-in and product management will open here once the store database is connected.
      </p>
      <Button asChild variant="luxeOutline" size="xl" className="mt-8"><Link to="/">Back to the shop</Link></Button>
    </div>
  );
}
