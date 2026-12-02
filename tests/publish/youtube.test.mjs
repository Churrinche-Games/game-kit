import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  pkcePair,
  authUrl,
  exchangeCode,
  saveToken,
  youtubeClient,
  SCOPES,
  parseClipText,
  videoResource,
  clipJobs,
} from "../../tools/publish/youtube.mjs";

const CLIENT = {
  client_id: "123.apps.googleusercontent.com",
  client_secret: "shh",
  auth_uri: "https://accounts.google.com/o/oauth2/auth",
  token_uri: "https://oauth2.googleapis.com/token",
};

// A fetch that answers from a list of [matcher, status, body] and records the calls.
function fakeFetch(routes) {
  const calls = [];
  const fn = async (url, init = {}) => {
    calls.push({ url: String(url), init });
    const route = routes.find(([match]) => match(String(url), init));
    if (!route) throw new Error(`unexpected fetch ${url}`);
    const [, status, body] = route;
    return new Response(JSON.stringify(body), { status });
  };
  fn.calls = calls;
  return fn;
}

test("pkcePair makes an S256 challenge of the verifier", () => {
  const { verifier, challenge } = pkcePair();
  assert.match(verifier, /^[A-Za-z0-9_-]{43,128}$/);
  assert.equal(challenge, createHash("sha256").update(verifier).digest("base64url"));
});

test("authUrl asks for an offline token with consent, PKCE and the upload and read scopes", () => {
  const url = new URL(authUrl(CLIENT, "http://127.0.0.1:5555", "chal", "st"));
  assert.equal(url.origin + url.pathname, CLIENT.auth_uri);
  const q = Object.fromEntries(url.searchParams);
  assert.deepEqual(q, {
    client_id: CLIENT.client_id,
    redirect_uri: "http://127.0.0.1:5555",
    response_type: "code",
    scope: SCOPES.join(" "),
    access_type: "offline",
    prompt: "consent select_account",
    code_challenge: "chal",
    code_challenge_method: "S256",
    state: "st",
  });
  assert.ok(SCOPES.includes("https://www.googleapis.com/auth/youtube.upload"));
});

test("exchangeCode trades the code for a refresh token", async () => {
  const fetch = fakeFetch([[(u) => u === CLIENT.token_uri, 200, { access_token: "a", refresh_token: "r" }]]);
  const token = await exchangeCode(CLIENT, "the-code", "the-verifier", "http://127.0.0.1:5555", fetch);
  assert.equal(token.refresh_token, "r");
  const body = Object.fromEntries(new URLSearchParams(fetch.calls[0].init.body));
  assert.deepEqual(body, {
    grant_type: "authorization_code",
    code: "the-code",
    code_verifier: "the-verifier",
    redirect_uri: "http://127.0.0.1:5555",
    client_id: CLIENT.client_id,
    client_secret: CLIENT.client_secret,
  });
});

test("exchangeCode fails clearly without a refresh token", async () => {
  const fetch = fakeFetch([[() => true, 200, { access_token: "a" }]]);
  await assert.rejects(exchangeCode(CLIENT, "c", "v", "http://x", fetch), /no refresh token/);
});

test("saveToken writes only the refresh token, readable by the owner alone", () => {
  const file = join(mkdtempSync(join(tmpdir(), "yt-")), "token.json");
  saveToken(file, { access_token: "a", refresh_token: "r", scope: "s" });
  assert.deepEqual(JSON.parse(readFileSync(file, "utf8")), { refresh_token: "r" });
  assert.equal(statSync(file).mode & 0o777, 0o600);
});

test("youtubeClient refreshes the access token once and names the signed-in channel", async () => {
  const dir = mkdtempSync(join(tmpdir(), "yt-"));
  writeFileSync(join(dir, "client.json"), JSON.stringify({ installed: CLIENT }));
  writeFileSync(join(dir, "token.json"), JSON.stringify({ refresh_token: "r" }));
  const fetch = fakeFetch([
    [(u) => u === CLIENT.token_uri, 200, { access_token: "acc" }],
    [(u) => u.startsWith("https://www.googleapis.com/youtube/v3/channels"), 200, {
      items: [{ id: "UC1", snippet: { title: "Churrinche Games" } }],
    }],
  ]);
  const yt = youtubeClient({ clientFile: join(dir, "client.json"), tokenFile: join(dir, "token.json"), fetch });
  assert.deepEqual(await yt.channel(), { id: "UC1", title: "Churrinche Games" });
  await yt.channel();
  assert.equal(fetch.calls.filter((c) => c.url === CLIENT.token_uri).length, 1);
  const refresh = Object.fromEntries(new URLSearchParams(fetch.calls[0].init.body));
  assert.equal(refresh.grant_type, "refresh_token");
  assert.equal(fetch.calls[1].init.headers.Authorization, "Bearer acc");
  assert.match(fetch.calls[1].url, /part=snippet&mine=true/);
});

test("parseClipText reads the title from the first line and the description after a blank line", () => {
  assert.deepEqual(parseClipText("Moneditas · coins\n\nMerge coins.\n\nFree.\n"), {
    title: "Moneditas · coins",
    description: "Merge coins.\n\nFree.",
  });
});

test("parseClipText refuses what YouTube refuses: no title, over 100 characters, < or >", () => {
  assert.throws(() => parseClipText("\n\nbody"), /title/);
  assert.throws(() => parseClipText("x".repeat(101) + "\n\nbody"), /100/);
  assert.throws(() => parseClipText("a <b>\n\nbody"), /< or >/);
  assert.throws(() => parseClipText("ok\n\n" + "é".repeat(2501)), /5000 bytes/);
});

test("videoResource: Gaming, in the clip's language, not for kids, embeddable", () => {
  const v = videoResource({ title: "T", description: "D" }, "es-419", "private");
  assert.deepEqual(v, {
    snippet: { title: "T", description: "D", categoryId: "20", defaultLanguage: "es-419", defaultAudioLanguage: "es-419" },
    status: { privacyStatus: "private", selfDeclaredMadeForKids: false, embeddable: true, license: "youtube" },
  });
  assert.throws(() => videoResource({ title: "T", description: "D" }, "es-419", "secret"), /privacy/);
});

test("clipJobs pairs each clip with its text and says what's missing", () => {
  const game = mkdtempSync(join(tmpdir(), "game-"));
  mkdirSync(join(game, "build/store"), { recursive: true });
  mkdirSync(join(game, "docs/store"), { recursive: true });
  writeFileSync(join(game, "build/store/clip-es-419.mp4"), "v");
  writeFileSync(join(game, "docs/store/clip.es-419.txt"), "Título\n\nTexto.\n");
  const jobs = clipJobs(game, ["es-419"]);
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].lang, "es-419");
  assert.equal(jobs[0].file, join(game, "build/store/clip-es-419.mp4"));
  assert.equal(jobs[0].text.title, "Título");
  assert.throws(() => clipJobs(game, ["en-US"]), /clip-en-US\.mp4.*tools\/clip\.sh/s);
  writeFileSync(join(game, "build/store/clip-en-US.mp4"), "v");
  assert.throws(() => clipJobs(game, ["en-US"]), /clip\.en-US\.txt/);
});

test("upload starts a resumable session with the metadata, then sends the file there", async () => {
  const dir = mkdtempSync(join(tmpdir(), "yt-"));
  writeFileSync(join(dir, "client.json"), JSON.stringify({ installed: CLIENT }));
  writeFileSync(join(dir, "token.json"), JSON.stringify({ refresh_token: "r" }));
  writeFileSync(join(dir, "clip.mp4"), "VIDEO");
  const calls = [];
  const fetch = async (url, init = {}) => {
    calls.push({ url: String(url), init });
    if (url === CLIENT.token_uri) return new Response(JSON.stringify({ access_token: "acc" }));
    if (String(url).startsWith("https://www.googleapis.com/upload/youtube/v3/videos")) {
      return new Response("", { status: 200, headers: { Location: "https://upload.example/session1" } });
    }
    if (url === "https://upload.example/session1") return new Response(JSON.stringify({ id: "vid1", status: { privacyStatus: "private" } }));
    throw new Error(`unexpected ${url}`);
  };
  const yt = youtubeClient({ clientFile: join(dir, "client.json"), tokenFile: join(dir, "token.json"), fetch });
  const meta = videoResource({ title: "T", description: "D" }, "en-US", "unlisted");
  const out = await yt.upload(join(dir, "clip.mp4"), meta);
  assert.deepEqual(out, { id: "vid1", url: "https://www.youtube.com/watch?v=vid1", privacy: "private" });
  const start = calls[1];
  assert.match(start.url, /uploadType=resumable&part=snippet%2Cstatus|uploadType=resumable&part=snippet,status/);
  assert.equal(start.init.method, "POST");
  assert.equal(start.init.headers["X-Upload-Content-Type"], "video/mp4");
  assert.equal(start.init.headers["X-Upload-Content-Length"], "5");
  assert.deepEqual(JSON.parse(start.init.body), meta);
  assert.equal(calls[2].init.method, "PUT");
  assert.equal(Buffer.from(calls[2].init.body).toString(), "VIDEO");
});
