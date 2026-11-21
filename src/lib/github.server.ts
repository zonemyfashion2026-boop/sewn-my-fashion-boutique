import { STORE_REPO, rawFileUrl } from "./product-utils";

const API = "https://api.github.com";

export class GitHubError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

function config() {
  return {
    owner: process.env["GITHUB_OWNER"] || STORE_REPO.owner,
    repo: process.env["GITHUB_REPO"] || STORE_REPO.repo,
    token: process.env["GITHUB_TOKEN"],
    branch: process.env["GITHUB_BRANCH"],
  };
}

export function githubConfigured() {
  return Boolean(config().token);
}

export function repoRef() {
  const { owner, repo } = config();
  return { owner, repo };
}

async function gh(path: string, init: RequestInit = {}, accept = "application/vnd.github+json") {
  const { token } = config();
  if (!token) throw new GitHubError(401, "GitHub token is not configured");
  const headers: Record<string, string> = {
    Accept: accept,
    Authorization: `Bearer ${token}`,
    "User-Agent": "zone-my-fashion-store",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  if (init.body) headers["Content-Type"] = "application/json";
  return fetch(`${API}${path}`, { ...init, headers });
}

async function fail(res: Response, what: string): Promise<never> {
  const body = await res.text();
  console.error(`GitHub ${what} failed [${res.status}]: ${body}`);
  let message = body;
  try {
    message = (JSON.parse(body) as { message?: string }).message ?? body;
  } catch {
    /* keep text */
  }
  throw new GitHubError(res.status, `GitHub ${what} failed (${res.status}): ${message.slice(0, 200)}`);
}

const encodePath = (p: string) => p.split("/").map(encodeURIComponent).join("/");

let repoCache: { key: string; branch: string; isPrivate: boolean } | null = null;

export async function getRepoInfo(): Promise<{ branch: string; isPrivate: boolean }> {
  const { owner, repo, branch } = config();
  const key = `${owner}/${repo}`;
  if (repoCache?.key === key) return { branch: branch || repoCache.branch, isPrivate: repoCache.isPrivate };
  const res = await gh(`/repos/${owner}/${repo}`);
  if (!res.ok) await fail(res, "repository lookup");
  const json = (await res.json()) as { default_branch: string; private: boolean };
  repoCache = { key, branch: json.default_branch, isPrivate: json.private };
  return { branch: branch || json.default_branch, isPrivate: json.private };
}

export async function getBranch() {
  return (await getRepoInfo()).branch;
}

export function utf8ToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

/** Current sha of a file (null when it doesn't exist), via its folder listing so large files work too. */
async function getSha(path: string, branch: string): Promise<string | null> {
  const { owner, repo } = config();
  const dir = path.includes("/") ? path.slice(0, path.lastIndexOf("/")) : "";
  const name = path.slice(path.lastIndexOf("/") + 1);
  const res = await gh(`/repos/${owner}/${repo}/contents/${encodePath(dir)}?ref=${encodeURIComponent(branch)}`);
  if (res.status === 404) return null;
  if (!res.ok) await fail(res, "folder listing");
  const list = (await res.json()) as { name: string; sha: string }[] | { name: string; sha: string };
  const entries = Array.isArray(list) ? list : [list];
  return entries.find((e) => e.name === name)?.sha ?? null;
}

/** Reads a JSON file from the repo; null when it doesn't exist yet. */
export async function readJson<T>(path: string): Promise<T | null> {
  const { owner, repo, token } = config();
  const branch = token ? await getBranch() : null;
  if (token && branch) {
    const res = await gh(`/repos/${owner}/${repo}/contents/${encodePath(path)}?ref=${encodeURIComponent(branch)}`, {}, "application/vnd.github.raw+json");
    if (res.status === 404) return null;
    if (!res.ok) await fail(res, `read ${path}`);
    return (await res.json()) as T;
  }
  // No token: public raw read, trying both common default branches.
  for (const b of ["main", "master"]) {
    const res = await fetch(rawFileUrl(b, path, { owner, repo }));
    if (res.ok) return (await res.json()) as T;
  }
  return null;
}

async function putFile(path: string, base64: string, message: string, branch: string, sha: string | null) {
  const { owner, repo } = config();
  const url = `/repos/${owner}/${repo}/contents/${encodePath(path)}`;
  const res = await gh(url, {
    method: "PUT",
    body: JSON.stringify({ message, content: base64, branch, ...(sha ? { sha } : {}) }),
  });
  // A brand-new, empty repository has no branch yet: the first file creates it.
  if (!sha && (res.status === 404 || res.status === 422)) {
    const text = await res.clone().text();
    if (/branch/i.test(text)) {
      return gh(url, { method: "PUT", body: JSON.stringify({ message, content: base64 }) });
    }
  }
  return res;
}

/** Read-modify-write of a JSON file, retrying when someone else changed it at the same moment. */
export async function updateJson<T>(path: string, fallback: T, mutate: (current: T) => T, message: string): Promise<T> {
  const branch = await getBranch();
  for (let attempt = 0; attempt < 3; attempt++) {
    const sha = await getSha(path, branch);
    const current = sha ? ((await readJson<T>(path)) ?? fallback) : fallback;
    const next = mutate(current);
    const res = await putFile(path, utf8ToBase64(JSON.stringify(next, null, 2)), message, branch, sha);
    if (res.ok) return next;
    if (res.status === 409 || res.status === 422) continue;
    await fail(res, `save ${path}`);
  }
  throw new GitHubError(409, "The store data changed while saving. Please try again.");
}

export async function uploadFile(path: string, base64: string, message: string): Promise<{ branch: string }> {
  const branch = await getBranch();
  const res = await putFile(path, base64, message, branch, null);
  if (!res.ok) await fail(res, "photo upload");
  return { branch };
}

export async function deleteFile(path: string, message: string): Promise<void> {
  const { owner, repo } = config();
  const branch = await getBranch();
  const sha = await getSha(path, branch);
  if (!sha) return;
  const res = await gh(`/repos/${owner}/${repo}/contents/${encodePath(path)}`, {
    method: "DELETE",
    body: JSON.stringify({ message, sha, branch }),
  });
  if (!res.ok && res.status !== 404) await fail(res, "photo delete");
}
