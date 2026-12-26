import { test } from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync, createVerify } from "node:crypto";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { signJwt, playClient, IMAGE_TYPES } from "../../tools/publish/play.mjs";

const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const KEY = {
  client_email: "publisher@demo.iam.gserviceaccount.com",
  private_key: privateKey.export({ type: "pkcs8", format: "pem" }),
  token_uri: "https://oauth2.googleapis.com/token",
};
const BASE = "https://androidpublisher.googleapis.com/androidpublisher/v3/applications/com.churrinche.demo";
const UPLOAD = "https://androidpublisher.googleapis.com/upload/androidpublisher/v3/applications/com.churrinche.demo";

const b64json = (s) => JSON.parse(Buffer.from(s, "base64url").toString());

test("signJwt makes an RS256 token for the Android Publisher scope", () => {
  const jwt = signJwt(KEY, 1000);
  const [h, p, s] = jwt.split(".");
  assert.deepEqual(b64json(h), { alg: "RS256", typ: "JWT" });
  assert.deepEqual(b64json(p), {
    iss: KEY.client_email,
    scope: "https://www.googleapis.com/auth/androidpublisher",
    aud: KEY.token_uri,
    iat: 1000,
    exp: 4600,
  });
  const verify = createVerify("RSA-SHA256");
  verify.update(`${h}.${p}`);
  assert.ok(verify.verify(publicKey, Buffer.from(s, "base64url")));
});

// A fake fetch: routes are "METHOD url" -> response body (object) or {status, body}.
function fakeFetch(routes) {
  const calls = [];
  const fetch = async (url, init = {}) => {
    const method = init.method ?? "GET";
    calls.push({ method, url, headers: init.headers ?? {}, body: init.body });
    if (url === KEY.token_uri) return json(200, { access_token: "tok" });
    const key = `${method} ${url}`;
    const r = typeof routes[key] === "function" ? routes[key]() : routes[key];
    if (r === undefined) return json(404, { error: { message: `no route ${key}` } });
    return r.status ? json(r.status, r.body) : json(200, r);
  };
  return { fetch, calls: () => calls.filter((c) => c.url !== KEY.token_uri) };
}
const json = (status, body) => new Response(JSON.stringify(body ?? {}), { status });

function keyFile() {
  const f = join(mkdtempSync(join(tmpdir(), "play-")), "key.json");
  writeFileSync(f, JSON.stringify(KEY));
  return f;
}

test("status reads the highest code and the tracks, then discards the edit", async () => {
  const { fetch, calls } = fakeFetch({
    [`POST ${BASE}/edits`]: { id: "e1" },
    [`GET ${BASE}/edits/e1/tracks`]: {
      tracks: [{ track: "production", releases: [{ versionCodes: ["1"], status: "completed" }] }, { track: "internal" }],
    },
    [`GET ${BASE}/edits/e1/bundles`]: { bundles: [{ versionCode: 1 }, { versionCode: 3 }] },
    [`DELETE ${BASE}/edits/e1`]: {},
  });
  const play = playClient({ keyFile: keyFile(), fetch });
  assert.deepEqual(await play.status("com.churrinche.demo"), { maxCode: 3, tracks: { production: [1], internal: [] } });
  assert.equal(calls().at(-1).method, "DELETE");
  assert.equal(calls()[0].headers.Authorization, "Bearer tok");
});

test("publish uploads, sets the track and commits", async () => {
  const dir = mkdtempSync(join(tmpdir(), "aab-"));
  writeFileSync(join(dir, "demo.aab"), "AAB");
  const { fetch, calls } = fakeFetch({
    [`POST ${BASE}/edits`]: { id: "e2" },
    [`POST ${UPLOAD}/edits/e2/bundles?uploadType=media`]: { versionCode: 2 },
    [`PUT ${BASE}/edits/e2/tracks/production`]: {},
    [`POST ${BASE}/edits/e2:commit`]: { id: "e2" },
  });
  const play = playClient({ keyFile: keyFile(), fetch });
  const result = await play.publish({
    pkg: "com.churrinche.demo",
    aabPath: join(dir, "demo.aab"),
    track: "production",
    code: 2,
    releaseName: "0.2.0",
    notes: { "es-419": "Hola.", "en-US": "Hello." },
  });
  assert.deepEqual(result, { notSentForReview: false });
  const c = calls();
  assert.deepEqual(c.map((x) => `${x.method} ${x.url}`), [
    `POST ${BASE}/edits`,
    `POST ${UPLOAD}/edits/e2/bundles?uploadType=media`,
    `PUT ${BASE}/edits/e2/tracks/production`,
    `POST ${BASE}/edits/e2:commit`,
  ]);
  assert.equal(c[1].headers["Content-Type"], "application/octet-stream");
  assert.equal(Buffer.from(c[1].body).toString(), "AAB");
  assert.deepEqual(JSON.parse(c[2].body), {
    track: "production",
    releases: [
      {
        name: "0.2.0",
        versionCodes: ["2"],
        status: "completed",
        releaseNotes: [
          { language: "es-419", text: "Hola." },
          { language: "en-US", text: "Hello." },
        ],
      },
    ],
  });
});

test("publish omits empty notes", async () => {
  const dir = mkdtempSync(join(tmpdir(), "aab-"));
  writeFileSync(join(dir, "demo.aab"), "AAB");
  const { fetch, calls } = fakeFetch({
    [`POST ${BASE}/edits`]: { id: "e3" },
    [`POST ${UPLOAD}/edits/e3/bundles?uploadType=media`]: { versionCode: 7 },
    [`PUT ${BASE}/edits/e3/tracks/internal`]: {},
    [`POST ${BASE}/edits/e3:commit`]: {},
  });
  await playClient({ keyFile: keyFile(), fetch }).publish({
    pkg: "com.churrinche.demo", aabPath: join(dir, "demo.aab"), track: "internal", code: 7, releaseName: "0.2.0-internal.7", notes: {},
  });
  assert.equal(JSON.parse(calls()[2].body).releases[0].releaseNotes, undefined);
});

test("publish retries the commit when Play wants changesNotSentForReview", async () => {
  const dir = mkdtempSync(join(tmpdir(), "aab-"));
  writeFileSync(join(dir, "demo.aab"), "AAB");
  const { fetch, calls } = fakeFetch({
    [`POST ${BASE}/edits`]: { id: "e4" },
    [`POST ${UPLOAD}/edits/e4/bundles?uploadType=media`]: { versionCode: 2 },
    [`PUT ${BASE}/edits/e4/tracks/production`]: {},
    [`POST ${BASE}/edits/e4:commit`]: {
      status: 400,
      body: { error: { message: "Changes cannot be sent for review automatically. Please set the query parameter changesNotSentForReview to true." } },
    },
    [`POST ${BASE}/edits/e4:commit?changesNotSentForReview=true`]: {},
  });
  const result = await playClient({ keyFile: keyFile(), fetch }).publish({
    pkg: "com.churrinche.demo", aabPath: join(dir, "demo.aab"), track: "production", code: 2, releaseName: "0.2.0", notes: {},
  });
  assert.deepEqual(result, { notSentForReview: true });
  assert.equal(calls().at(-1).url, `${BASE}/edits/e4:commit?changesNotSentForReview=true`);
});

test("an API error names the call, the status and Play's message", async () => {
  const { fetch } = fakeFetch({
    [`POST ${BASE}/edits`]: { status: 403, body: { error: { message: "The caller does not have permission" } } },
  });
  await assert.rejects(playClient({ keyFile: keyFile(), fetch }).status("com.churrinche.demo"), {
    message: `Play POST ${BASE}/edits: 403 The caller does not have permission`,
  });
});

test("listings reads the default language, each language's texts and image hashes, then discards the edit", async () => {
  const routes = {
    [`POST ${BASE}/edits`]: { id: "e1" },
    [`GET ${BASE}/edits/e1/details`]: { defaultLanguage: "es-419" },
    [`GET ${BASE}/edits/e1/listings`]: { listings: [{ language: "es-419", title: "Hola" }] },
    [`DELETE ${BASE}/edits/e1`]: {},
  };
  for (const t of IMAGE_TYPES) routes[`GET ${BASE}/edits/e1/listings/es-419/${t}`] = t === "icon" ? { images: [{ sha256: "aa" }] } : {};
  const { fetch, calls } = fakeFetch(routes);
  const got = await playClient({ keyFile: keyFile(), fetch }).listings("com.churrinche.demo");
  assert.equal(got.defaultLanguage, "es-419");
  assert.deepEqual(got.listings["es-419"].text, { title: "Hola" });
  assert.deepEqual(got.listings["es-419"].images.icon, ["aa"]);
  assert.deepEqual(got.listings["es-419"].images.phoneScreenshots, []);
  assert.equal(calls().at(-1).method, "DELETE");
});

function listingRoutes(extra = {}) {
  return {
    [`POST ${BASE}/edits`]: { id: "e1" },
    [`PUT ${BASE}/edits/e1/listings/en-US`]: {},
    [`DELETE ${BASE}/edits/e1/listings/en-US/icon`]: {},
    [`POST ${UPLOAD}/edits/e1/listings/en-US/icon?uploadType=media`]: {},
    [`POST ${BASE}/edits/e1:commit`]: {},
    [`DELETE ${BASE}/edits/e1`]: {},
    ...extra,
  };
}
function iconChange() {
  const file = join(mkdtempSync(join(tmpdir(), "img-")), "i.png");
  writeFileSync(file, "png");
  return [{ lang: "en-US", text: { title: "Hello" }, images: { icon: [{ file }] } }];
}

test("updateListings leaves everything unsent unless it's told to send for review", async () => {
  // An app's commit sends all that is waiting, not only the listing: an unreleased game went to review once.
  const unsent = `POST ${BASE}/edits/e1:commit?changesNotSentForReview=true`;
  const { fetch, calls } = fakeFetch(listingRoutes({ [unsent]: {} }));
  const r = await playClient({ keyFile: keyFile(), fetch }).updateListings("com.churrinche.demo", iconChange());
  assert.deepEqual(r, { notSentForReview: true });
  assert.deepEqual(calls().filter((c) => c.url.includes(":commit")).map((c) => `${c.method} ${c.url}`), [unsent]);
});

test("updateListings discards the edit when Play can't leave it unsent, instead of sending it", async () => {
  const { fetch, calls } = fakeFetch(
    listingRoutes({
      [`POST ${BASE}/edits/e1:commit?changesNotSentForReview=true`]: {
        status: 400,
        body: { error: { message: "The query parameter changesNotSentForReview must not be set." } },
      },
    }),
  );
  await assert.rejects(playClient({ keyFile: keyFile(), fetch }).updateListings("com.churrinche.demo", iconChange()), /must not be set/);
  assert.equal(calls().some((c) => c.url.endsWith(":commit")), false);
  assert.equal(`${calls().at(-1).method} ${calls().at(-1).url}`, `DELETE ${BASE}/edits/e1`);
});

test("updateListings writes the texts, replaces the images in order and commits once", async () => {
  const { fetch, calls } = fakeFetch(listingRoutes());
  const r = await playClient({ keyFile: keyFile(), fetch }).updateListings("com.churrinche.demo", iconChange(), { review: true });
  assert.deepEqual(r, { notSentForReview: false });
  assert.deepEqual(calls().map((c) => `${c.method} ${c.url.split("/edits")[1]}`), [
    "POST ", "PUT /e1/listings/en-US", "DELETE /e1/listings/en-US/icon",
    "POST /e1/listings/en-US/icon?uploadType=media", "POST /e1:commit",
  ]);
  assert.deepEqual(JSON.parse(calls()[1].body), { language: "en-US", title: "Hello" });
  assert.equal(calls()[3].headers["Content-Type"], "image/png");
});

test("updateListings discards the edit when an image is refused, so Play keeps what it had", async () => {
  const { fetch, calls } = fakeFetch(
    listingRoutes({ [`POST ${UPLOAD}/edits/e1/listings/en-US/icon?uploadType=media`]: { status: 400, body: { error: { message: "bad image" } } } }),
  );
  await assert.rejects(playClient({ keyFile: keyFile(), fetch }).updateListings("com.churrinche.demo", iconChange()), /bad image/);
  assert.equal(`${calls().at(-1).method} ${calls().at(-1).url}`, `DELETE ${BASE}/edits/e1`);
});
