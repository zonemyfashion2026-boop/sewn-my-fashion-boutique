import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent } from "react";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { adminStatusQuery, settingsQuery } from "@/lib/catalog";
import { compressImage } from "@/lib/image-compress";
import { settingsInputSchema } from "@/lib/product-schema";
import { saveSettings, uploadImage } from "@/lib/store.functions";
import type { SiteSettings } from "@/lib/types";

export const Route = createFileRoute("/admin/settings")({
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(adminStatusQuery);
    await context.queryClient.ensureQueryData(settingsQuery);
  },
  head: () => ({ meta: [{ title: "Settings — Zone My Fashion Admin" }, { name: "description", content: "Manage Zone My Fashion website and contact settings." }, { property: "og:title", content: "Settings — Zone My Fashion Admin" }, { property: "og:description", content: "Manage Zone My Fashion website and contact settings." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: SettingsPage,
});

type TextKey = "brandName" | "tagline" | "heroHeadline" | "heroDescription" | "whatsappNumber" | "phone" | "email" | "address" | "mapsUrl" | "mapsEmbedUrl" | "instagramUrl" | "facebookUrl";
type AboutKey = "companyName" | "intro" | "story" | "mission" | "vision" | "philosophy";

const FIELDS: { key: TextKey; label: string; long?: boolean; hint?: string }[] = [
  { key: "brandName", label: "Brand name" },
  { key: "tagline", label: "Tagline" },
  { key: "heroHeadline", label: "Homepage headline" },
  { key: "heroDescription", label: "Homepage description", long: true },
  { key: "whatsappNumber", label: "Business WhatsApp number", hint: "With country code, e.g. 919876543210" },
  { key: "phone", label: "Contact number" },
  { key: "email", label: "Gmail address" },
  { key: "address", label: "Business address", long: true },
  { key: "mapsUrl", label: "Google Maps link" },
  { key: "mapsEmbedUrl", label: "Google Maps embed link" },
  { key: "instagramUrl", label: "Instagram URL" },
  { key: "facebookUrl", label: "Facebook URL" },
];
const ABOUT: { key: AboutKey; label: string }[] = [
  { key: "companyName", label: "Company name" },
  { key: "intro", label: "Company introduction" },
  { key: "story", label: "Brand story" },
  { key: "mission", label: "Mission" },
  { key: "vision", label: "Vision" },
  { key: "philosophy", label: "Fashion philosophy" },
];

function SettingsPage() {
  const { data } = useSuspenseQuery(settingsQuery);
  return <SettingsForm initial={data} />;
}

function SettingsForm({ initial }: { initial: SiteSettings }) {
  const queryClient = useQueryClient();
  const save = useServerFn(saveSettings);
  const upload = useServerFn(uploadImage);
  const [s, setS] = useState<SiteSettings>(initial);
  const [saving, setSaving] = useState(false);
  const [logoBusy, setLogoBusy] = useState(false);

  async function onLogo(file: File | undefined) {
    if (!file) return;
    setLogoBusy(true);
    try {
      const c = await compressImage(file, 600, 0.9);
      const { url } = await upload({ data: { fileName: file.name, base64: c.base64, extension: c.extension, folder: "branding" } });
      setS((p) => ({ ...p, logoUrl: url }));
      toast.success("Logo uploaded — press Save settings to apply it");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't upload the logo");
    } finally {
      setLogoBusy(false);
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    const parsed = settingsInputSchema.safeParse(s);
    if (!parsed.success) return void toast.error(parsed.error.issues[0]?.message ?? "Please check the form");
    setSaving(true);
    try {
      const saved = await save({ data: parsed.data });
      queryClient.setQueryData(settingsQuery.queryKey, saved);
      toast.success("Settings saved");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't save settings");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <div>
        <p className="eyebrow">Website</p>
        <h1 className="mt-2 text-2xl text-foreground sm:text-3xl">Contact & website settings</h1>
      </div>
      <section className="grid gap-4 rounded-sm border border-border bg-card p-5 sm:grid-cols-2">
        {FIELDS.map((f) => (
          <div key={f.key} className={f.long ? "space-y-1.5 sm:col-span-2" : "space-y-1.5"}>
            <Label htmlFor={`s-${f.key}`}>{f.label}</Label>
            {f.long ? (
              <Textarea id={`s-${f.key}`} rows={3} value={s[f.key]} onChange={(e) => setS((p) => ({ ...p, [f.key]: e.target.value }))} />
            ) : (
              <Input id={`s-${f.key}`} value={s[f.key]} onChange={(e) => setS((p) => ({ ...p, [f.key]: e.target.value }))} />
            )}
            {f.hint && <p className="text-xs text-muted-foreground">{f.hint}</p>}
          </div>
        ))}
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="s-logo">Website logo (optional)</Label>
          <div className="flex items-center gap-3">
            {s.logoUrl && <img src={s.logoUrl} alt="Current logo" className="h-14 w-14 rounded-sm object-contain" />}
            <Input id="s-logo" type="file" accept="image/*" disabled={logoBusy} onChange={(e) => onLogo(e.target.files?.[0])} />
            {logoBusy && <Loader2 className="h-4 w-4 animate-spin" />}
            {s.logoUrl && <Button type="button" variant="ghost" size="sm" onClick={() => setS((p) => ({ ...p, logoUrl: null }))}>Use default</Button>}
          </div>
        </div>
      </section>
      <section className="space-y-4 rounded-sm border border-border bg-card p-5">
        <h2 className="font-display text-sm tracking-[0.15em] text-primary">About Us page</h2>
        {ABOUT.map((f) => (
          <div key={f.key} className="space-y-1.5">
            <Label htmlFor={`a-${f.key}`}>{f.label}</Label>
            <Textarea id={`a-${f.key}`} rows={f.key === "companyName" ? 1 : 3} value={s.about[f.key]} onChange={(e) => setS((p) => ({ ...p, about: { ...p.about, [f.key]: e.target.value } }))} />
          </div>
        ))}
      </section>
      <Button type="submit" variant="luxe" size="xl" disabled={saving} className="w-full sm:w-auto">
        {saving ? <Loader2 className="animate-spin" /> : <Save />} Save settings
      </Button>
    </form>
  );
}
