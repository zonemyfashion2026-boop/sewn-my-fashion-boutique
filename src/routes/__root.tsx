import { QueryClient, QueryClientProvider, useSuspenseQuery } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useLocation,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { Toaster } from "@/components/ui/sonner";
import { SiteHeader } from "@/components/site/header";
import { SiteFooter } from "@/components/site/footer";
import { FloatingWhatsApp } from "@/components/site/floating-whatsapp";
import { CartProvider } from "@/lib/cart";
import { settingsQuery } from "@/lib/catalog";

function NotFoundComponent() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-emerald-glow px-4 py-20">
      <div className="max-w-md text-center">
        <p className="eyebrow">Lost in style</p>
        <h1 className="mt-4 text-7xl text-gold-gradient sm:text-8xl">404</h1>
        <h2 className="mt-4 text-xl text-foreground">This page has stepped out</h2>
        <p className="mt-3 font-serif text-lg italic text-muted-foreground">
          The page you are looking for doesn't exist or has moved. Let's get you back to the collection.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/" className="inline-flex h-12 items-center bg-gold-gradient px-8 text-xs font-medium uppercase tracking-[0.2em] text-primary-foreground shadow-gold">
            Go home
          </Link>
          <Link to="/products" className="inline-flex h-12 items-center border border-primary/60 px-8 text-xs font-medium uppercase tracking-[0.2em] text-primary hover:bg-primary hover:text-primary-foreground">
            Shop products
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  loader: ({ context }) => context.queryClient.ensureQueryData(settingsQuery),
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { name: "theme-color", content: "#0f0e0c" },
      { title: "Zone My Fashion — Premium Women's Fashion" },
      { name: "description", content: "Shop premium Jeans, Tops and Combo sets from Zone My Fashion. Order easily on WhatsApp." },
      { name: "author", content: "Zone My Fashion" },
      { property: "og:site_name", content: "Zone My Fashion" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Cinzel:wght@400;500;600;700&family=Cormorant+Garamond:ital,wght@0,400;0,500;1,400;1,500&family=Jost:wght@300;400;500;600&display=swap",
      },
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="dark">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <CartProvider>
        <SiteLayout />
      </CartProvider>
    </QueryClientProvider>
  );
}

function SiteLayout() {
  const { data: settings } = useSuspenseQuery(settingsQuery);
  const { pathname } = useLocation();
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    // The admin panel has its own header and no floating WhatsApp button.
    return (
      <>
        <Outlet />
        <Toaster position="top-center" richColors closeButton />
      </>
    );
  }
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground">
        Skip to content
      </a>
      <SiteHeader logoUrl={settings.logoUrl} />
      <main id="main" key={pathname} className="animate-page-in flex-1">
        {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
        <Outlet />
      </main>
      <SiteFooter settings={settings} />
      <FloatingWhatsApp number={settings.whatsappNumber} brandName={settings.brandName} />
      <Toaster position="top-center" richColors closeButton />
    </div>
  );
}
