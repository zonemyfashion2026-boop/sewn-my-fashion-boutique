import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms & Conditions — Zone My Fashion" },
      { name: "description", content: "Terms for ordering from Zone My Fashion via WhatsApp." },
      { property: "og:title", content: "Terms & Conditions — Zone My Fashion" },
      { property: "og:description", content: "Terms for ordering via WhatsApp." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <article className="mx-auto max-w-3xl px-5 py-16 leading-relaxed text-muted-foreground">
      <p className="eyebrow">Legal</p>
      <h1 className="mt-3 text-3xl text-foreground">Terms &amp; Conditions</h1>
      <p className="mt-6">All orders are placed and confirmed through WhatsApp. Sending an order message is a request — it is confirmed only when our team replies.</p>
      <p className="mt-4">Prices and stock shown on the website may change. We confirm final availability, price and delivery charges before your order is processed.</p>
      <p className="mt-4">Exchange and return terms will be shared with you on WhatsApp at the time of order.</p>
    </article>
  ),
});
