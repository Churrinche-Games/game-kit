// A small Google Play Developer API (Android Publisher v3) client: a service account key,
// built-in fetch and crypto, no packages.
import { createSign } from "node:crypto";
import { readFileSync } from "node:fs";

const SCOPE = "https://www.googleapis.com/auth/androidpublisher";
const API = "https://androidpublisher.googleapis.com/androidpublisher/v3/applications";
const UPLOAD_API = "https://androidpublisher.googleapis.com/upload/androidpublisher/v3/applications";

const b64 = (obj) => Buffer.from(JSON.stringify(obj)).toString("base64url");

export function signJwt(key, nowSeconds) {
  const head = b64({ alg: "RS256", typ: "JWT" });
  const claims = b64({ iss: key.client_email, scope: SCOPE, aud: key.token_uri, iat: nowSeconds, exp: nowSeconds + 3600 });
  const sign = createSign("RSA-SHA256");
  sign.update(`${head}.${claims}`);
  return `${head}.${claims}.${sign.sign(key.private_key).toString("base64url")}`;
}

export function playClient({ keyFile, fetch = globalThis.fetch, now = () => Date.now() }) {
  let token = null;

  async function accessToken() {
    if (token) return token;
    const key = JSON.parse(readFileSync(keyFile, "utf8"));
    const res = await fetch(key.token_uri, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
        assertion: signJwt(key, Math.floor(now() / 1000)),
      }).toString(),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(`Play sign-in: ${res.status} ${body.error_description ?? body.error ?? ""}`.trim());
    token = body.access_token;
    return token;
  }

  async function call(method, url, { json, body, contentType } = {}) {
    const headers = { Authorization: `Bearer ${await accessToken()}` };
    if (json !== undefined) headers["Content-Type"] = "application/json";
    if (contentType) headers["Content-Type"] = contentType;
    const res = await fetch(url, { method, headers, body: json !== undefined ? JSON.stringify(json) : body });
    const text = await res.text();
    const parsed = text ? JSON.parse(text) : {};
    if (!res.ok) throw new Error(`Play ${method} ${url}: ${res.status} ${parsed.error?.message ?? text}`);
    return parsed;
  }

  async function withEdit(pkg, fn) {
    const edit = await call("POST", `${API}/${pkg}/edits`, { json: {} });
    return fn(`${API}/${pkg}/edits/${edit.id}`, `${UPLOAD_API}/${pkg}/edits/${edit.id}`);
  }

  return {
    // The highest version code Play has (any track) and the codes each track's releases hold.
    async status(pkg) {
      return withEdit(pkg, async (edit) => {
        const { tracks = [] } = await call("GET", `${edit}/tracks`);
        const { bundles = [] } = await call("GET", `${edit}/bundles`);
        await call("DELETE", edit);
        const byTrack = {};
        for (const t of tracks) byTrack[t.track] = (t.releases ?? []).flatMap((r) => (r.versionCodes ?? []).map(Number));
        const codes = [...bundles.map((b) => Number(b.versionCode)), ...Object.values(byTrack).flat()];
        return { maxCode: codes.length ? Math.max(...codes) : 0, tracks: byTrack };
      });
    },

    // Uploads the bundle and releases it on the track, in one edit.
    async publish({ pkg, aabPath, track, code, releaseName, notes }) {
      return withEdit(pkg, async (edit, upload) => {
        const uploaded = await call("POST", `${upload}/bundles?uploadType=media`, {
          body: readFileSync(aabPath),
          contentType: "application/octet-stream",
        });
        if (Number(uploaded.versionCode) !== code) {
          throw new Error(`Play read version code ${uploaded.versionCode} from the bundle, expected ${code}`);
        }
        const release = { name: releaseName, versionCodes: [String(code)], status: "completed" };
        const releaseNotes = Object.entries(notes).map(([language, text]) => ({ language, text }));
        if (releaseNotes.length) release.releaseNotes = releaseNotes;
        await call("PUT", `${edit}/tracks/${track}`, { json: { track, releases: [release] } });
        try {
          await call("POST", `${edit}:commit`);
          return { notSentForReview: false };
        } catch (err) {
          if (!/changesNotSentForReview/.test(err.message)) throw err;
          await call("POST", `${edit}:commit?changesNotSentForReview=true`);
          return { notSentForReview: true };
        }
      });
    },
  };
}
