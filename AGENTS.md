<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Store products and settings live as JSON in the GitHub repo and are read/written through `src/lib/store.functions.ts`; Supabase is only used for auth/roles. Why: owner wanted image hosting outside Supabase.
- Customer-visible products must pass `isAvailable` (active and not booked); the public product list filters the same way server-side. Why: booked products must never show in the shop.

- Use the shared taxonomy for storefront and admin categories; normalize legacy categories on reads and cached mutations without deleting existing products or changing codes. Why: existing GitHub catalog rows remain compatible.
- Use ProductBrowser for collection-first, size-gated listings and pass its selected size into cart and booking controls. Why: availability and order sizes must stay consistent.
- Keep bundle presets in the shared taxonomy and reuse them in shop summaries and admin forms. Why: offer contents and default prices must not drift between screens.
- Use latestProducts for the homepage's newest additions and keep collection artwork in the shared category configuration. Why: homepage ordering must not depend on featured flags and collection imagery stays consistent across navigation.
