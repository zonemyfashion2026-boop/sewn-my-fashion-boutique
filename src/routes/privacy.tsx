import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy — Zone My Fashion" },
      { name: "description", content: "How Zone My Fashion handles your information." },
      { property: "og:title", content: "Privacy Policy — Zone My Fashion" },
      { property: "og:description", content: "How we handle your information." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <article className="mx-auto max-w-3xl px-5 py-16 leading-relaxed text-muted-foreground">
      <p className="eyebrow">Legal</p>
      <h1 className="mt-3 text-3xl text-foreground">Privacy Policy</h1>
      <p className="mt-6">We do not ask you to create an account or pay online. Your shopping bag is saved only on your own device.</p>
      <p className="mt-4">When you send an order on WhatsApp, we receive the details you choose to share (your name, number and order) and use them only to confirm and deliver your order.</p>
      <p className="mt-4">We never sell your information. Contact us any time to ask us to delete your details.</p>
    </article>
  ),
});
