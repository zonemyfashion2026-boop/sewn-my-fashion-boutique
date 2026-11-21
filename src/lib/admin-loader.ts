import type { QueryClient } from "@tanstack/react-query";
import { adminProductsQuery, adminStatusQuery } from "./catalog";

/** Loads admin products only when signed in; the /admin layout shows the sign-in form otherwise. */
export async function loadAdminProducts(queryClient: QueryClient) {
  const status = await queryClient.ensureQueryData(adminStatusQuery);
  if (status.admin) await queryClient.ensureQueryData(adminProductsQuery);
}
