import { createFileRoute, Link, Outlet, useNavigate, useRouter } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent } from "react";
import { Eye, EyeOff, LayoutDashboard, Loader2, LogOut, Package, Plus, Settings, ShieldCheck, Store } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BrandWordmark } from "@/components/site/brand";
import { adminStatusQuery } from "@/lib/catalog";
import { adminLogin, adminLogout } from "@/lib/store.functions";
import { clearAdminToken, saveAdminToken } from "@/lib/admin-token";

export const Route = createFileRoute("/admin")({
  // Admin sign-in lives in browser storage, so admin pages render in the browser only.
  ssr: false,
  pendingComponent: AdminPending,
  loader: ({ context }) => context.queryClient.ensureQueryData(adminStatusQuery),
  head: () => ({
    meta: [
      { title: "Admin Panel — Zone My Fashion" },
      { name: "description", content: "Store management for Zone My Fashion." },
      { property: "og:title", content: "Admin Panel — Zone My Fashion" },
      { property: "og:description", content: "Store management." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminLayout,
});

const NAV = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { to: "/admin/products", label: "Products", icon: Package, exact: false },
  { to: "/admin/products/new", label: "Add", icon: Plus, exact: true },
  { to: "/admin/settings", label: "Settings", icon: Settings, exact: true },
] as const;

function AdminPending() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <Loader2 className="h-6 w-6 animate-spin text-primary" />
    </div>
  );
}

function AdminLayout() {
  const { data: status } = useSuspenseQuery(adminStatusQuery);
  if (!status.admin) return <AdminLogin />;
  return (
    <div className="min-h-screen bg-background">
      <AdminTopBar />
      <div className="mx-auto max-w-6xl px-4 pb-28 pt-6 sm:px-6 sm:pb-12 sm:pt-8">
        {!status.githubReady && (
          <p className="mb-6 rounded-sm border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
            The GitHub key for photo storage is missing, so products can't be saved yet.
          </p>
        )}
        <Outlet />
      </div>
      <nav aria-label="Admin" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-border bg-card/95 backdrop-blur sm:hidden">
        {NAV.map((n) => (
          <Link
            key={n.to}
            to={n.to}
            activeOptions={{ exact: n.exact }}
            activeProps={{ className: "text-primary" }}
            className="flex flex-col items-center gap-1 py-2.5 text-[0.65rem] uppercase tracking-wider text-muted-foreground"
          >
            <n.icon className="h-5 w-5" />
            {n.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}

function AdminTopBar() {
  const logout = useServerFn(adminLogout);
  const queryClient = useQueryClient();
  const router = useRouter();
  async function signOut() {
    clearAdminToken();
    await logout().catch(() => undefined);
    queryClient.removeQueries({ queryKey: ["admin"] });
    await router.invalidate();
    toast.success("Signed out");
  }
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6">
        <Link to="/admin" className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-primary" />
          <BrandWordmark className="text-sm sm:text-base" />
        </Link>
        <nav aria-label="Admin sections" className="ml-6 hidden items-center gap-1 sm:flex">
          {NAV.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              activeOptions={{ exact: n.exact }}
              activeProps={{ className: "bg-muted text-primary" }}
              className="flex items-center gap-2 rounded-sm px-3 py-2 text-xs uppercase tracking-[0.15em] text-muted-foreground transition-colors hover:text-primary"
            >
              <n.icon className="h-4 w-4" />
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <Button asChild variant="ghost" size="sm" className="text-muted-foreground">
            <Link to="/"><Store /> <span className="hidden sm:inline">View shop</span></Link>
          </Button>
          <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={signOut} aria-label="Sign out">
            <LogOut /> <span className="hidden sm:inline">Sign out</span>
          </Button>
        </div>
      </div>
    </header>
  );
}

function AdminLogin() {
  const login = useServerFn(adminLogin);
  const queryClient = useQueryClient();
  const router = useRouter();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!password) return setError("Enter the admin password.");
    setBusy(true);
    setError(null);
    try {
      const res = await login({ data: { password } });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      if (res.token) saveAdminToken(res.token);
      await queryClient.invalidateQueries({ queryKey: ["admin"] });
      await router.invalidate();
      toast.success("Welcome back");
      void navigate({ to: "/admin" });
    } catch {
      setError("Couldn't sign in. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-emerald-glow px-5 py-16">
      <form onSubmit={submit} className="w-full max-w-sm rounded-sm border border-border bg-card p-7 shadow-card sm:p-9">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-primary/40 text-primary">
          <ShieldCheck className="h-6 w-6" strokeWidth={1.4} />
        </div>
        <h1 className="mt-5 text-center text-2xl text-foreground">Admin Panel</h1>
        <p className="mt-2 text-center text-sm text-muted-foreground">Sign in to manage products, stock and settings.</p>
        <div className="mt-7 space-y-2">
          <Label htmlFor="admin-password">Password</Label>
          <div className="relative">
            <Input
              id="admin-password"
              type={show ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-12 pr-12"
              autoFocus
            />
            <button
              type="button"
              onClick={() => setShow((s) => !s)}
              aria-label={show ? "Hide password" : "Show password"}
              className="absolute right-1 top-1 flex h-10 w-10 items-center justify-center text-muted-foreground hover:text-primary"
            >
              {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        </div>
        <Button type="submit" variant="luxe" size="xl" className="mt-6 w-full" disabled={busy}>
          {busy ? <Loader2 className="animate-spin" /> : <ShieldCheck />} Sign in
        </Button>
        <Link to="/" className="mt-5 block text-center text-xs uppercase tracking-[0.2em] text-muted-foreground hover:text-primary">
          Back to the shop
        </Link>
      </form>
    </div>
  );
}
