import { createMiddleware } from "@tanstack/react-start";

/** Browser-side copy of the signed admin token. Works inside iframes where cookies are blocked. */
export const ADMIN_TOKEN_KEY = "zmf-admin-token";
export const ADMIN_TOKEN_HEADER = "x-admin-token";

export function readAdminToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(ADMIN_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function saveAdminToken(token: string) {
  try {
    window.localStorage.setItem(ADMIN_TOKEN_KEY, token);
  } catch {
    // storage blocked — the session cookie may still work
  }
}

export function clearAdminToken() {
  try {
    window.localStorage.removeItem(ADMIN_TOKEN_KEY);
  } catch {
    // ignore
  }
}

/** Sends the stored admin token with every server function call. */
export const attachAdminToken = createMiddleware({ type: "function" }).client(async ({ next }) => {
  const token = readAdminToken();
  return next({ headers: token ? { [ADMIN_TOKEN_HEADER]: token } : {} });
});
