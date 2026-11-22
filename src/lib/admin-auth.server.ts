import { getRequestHeader, useSession } from "@tanstack/react-start/server";

type AdminSession = { admin?: boolean };

const MAX_AGE = 60 * 60 * 24 * 7;
const TOKEN_HEADER = "x-admin-token";

function secret() {
  const password = process.env["SESSION_SECRET"];
  if (!password) throw new Error("SESSION_SECRET is not set");
  return password;
}

function sessionConfig() {
  return {
    password: secret(),
    name: "zmf-admin",
    maxAge: MAX_AGE,
    // "none" lets the cookie work inside the editor preview frame where the browser allows it.
    cookie: { httpOnly: true, secure: true, sameSite: "none" as const, path: "/" },
  };
}

async function sha256(text: string): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
}

function equalBytes(a: Uint8Array, b: Uint8Array) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i]! ^ b[i]!;
  return diff === 0;
}

/** Constant-time comparison of the typed password with the expected one (Web Crypto, works on Workers). */
export async function passwordMatches(input: string, expected: string): Promise<boolean> {
  const [a, b] = await Promise.all([sha256(input), sha256(expected)]);
  return equalBytes(a, b);
}

function toB64Url(bytes: Uint8Array) {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function hmac(payload: string): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`zmf-admin:${payload}`)));
}

/** Signed token "<expiresAtMs>.<signature>" stored by the browser and sent as a header. */
export async function createAdminToken(): Promise<string> {
  const exp = String(Date.now() + MAX_AGE * 1000);
  return `${exp}.${toB64Url(await hmac(exp))}`;
}

export async function verifyAdminToken(token: string | undefined | null): Promise<boolean> {
  if (!token || token.length > 200) return false;
  const [exp, sig] = token.split(".");
  if (!exp || !sig || !/^\d+$/.test(exp) || Number(exp) < Date.now()) return false;
  const expected = new TextEncoder().encode(toB64Url(await hmac(exp)));
  return equalBytes(new TextEncoder().encode(sig), expected);
}

export async function getAdminSession() {
  return useSession<AdminSession>(sessionConfig());
}

export async function isAdmin(): Promise<boolean> {
  if (await verifyAdminToken(getRequestHeader(TOKEN_HEADER))) return true;
  try {
    const session = await getAdminSession();
    return session.data.admin === true;
  } catch {
    return false;
  }
}

export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) throw new Error("Your admin session has ended. Please sign in again.");
}
