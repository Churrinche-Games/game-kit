// A small YouTube Data API v3 client for the studio's channel: OAuth for an installed app (a
// Desktop OAuth client, PKCE, a refresh token kept outside every repo), built-in fetch and
// crypto, no packages. YouTube doesn't take service accounts, so it signs in as Juan once
// (youtube-auth.mjs) and uses the refresh token after that.
import { createHash, randomBytes } from "node:crypto";
import { readFileSync, writeFileSync, chmodSync } from "node:fs";

export const SCOPES = [
  "https://www.googleapis.com/auth/youtube.upload",
  "https://www.googleapis.com/auth/youtube.readonly",
];
const API = "https://www.googleapis.com/youtube/v3";

export function pkcePair() {
  const verifier = randomBytes(48).toString("base64url");
  return { verifier, challenge: createHash("sha256").update(verifier).digest("base64url") };
}

// The Google sign-in page. "select_account" shows the account picker, where the brand channel
// is chosen; "consent" makes Google hand out a refresh token every time.
export function authUrl(client, redirectUri, challenge, state) {
  const q = new URLSearchParams({
    client_id: client.client_id,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: SCOPES.join(" "),
    access_type: "offline",
    prompt: "consent select_account",
    code_challenge: challenge,
    code_challenge_method: "S256",
    state,
  });
  return `${client.auth_uri}?${q}`;
}

async function postToken(client, params, fetch) {
  const res = await fetch(client.token_uri, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ ...params, client_id: client.client_id, client_secret: client.client_secret }).toString(),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`YouTube sign-in: ${res.status} ${body.error_description ?? body.error ?? ""}`.trim());
  return body;
}

export async function exchangeCode(client, code, verifier, redirectUri, fetch = globalThis.fetch) {
  const token = await postToken(
    client,
    { grant_type: "authorization_code", code, code_verifier: verifier, redirect_uri: redirectUri },
    fetch,
  );
  if (!token.refresh_token) throw new Error("YouTube sign-in: no refresh token in Google's answer");
  return token;
}

export function readClient(clientFile) {
  const json = JSON.parse(readFileSync(clientFile, "utf8"));
  const client = json.installed ?? json.web;
  if (!client) throw new Error(`${clientFile}: not an OAuth client (expected a Desktop app client)`);
  return client;
}

export function saveToken(tokenFile, token) {
  writeFileSync(tokenFile, JSON.stringify({ refresh_token: token.refresh_token }) + "\n", { mode: 0o600 });
  chmodSync(tokenFile, 0o600);
}

export function youtubeClient({ clientFile, tokenFile, fetch = globalThis.fetch }) {
  let access = null;

  async function accessToken() {
    if (access) return access;
    const client = readClient(clientFile);
    const { refresh_token } = JSON.parse(readFileSync(tokenFile, "utf8"));
    access = (await postToken(client, { grant_type: "refresh_token", refresh_token }, fetch)).access_token;
    return access;
  }

  async function call(method, url) {
    const res = await fetch(url, { method, headers: { Authorization: `Bearer ${await accessToken()}` } });
    const text = await res.text();
    const parsed = text ? JSON.parse(text) : {};
    if (!res.ok) throw new Error(`YouTube ${method} ${url}: ${res.status} ${parsed.error?.message ?? text}`);
    return parsed;
  }

  return {
    // The channel the token belongs to, {id, title}.
    async channel() {
      const { items = [] } = await call("GET", `${API}/channels?part=snippet&mine=true`);
      if (!items.length) throw new Error("YouTube: the signed-in account has no channel");
      return { id: items[0].id, title: items[0].snippet.title };
    },
  };
}
