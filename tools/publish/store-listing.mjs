// A game's Google Play listing as the game's repo has it: one docs/store/listing.<lang>.md per
// language, the clip links in docs/store/youtube.md, and the images tools/store.sh renders into
// build/store. Compared with what Play has, so only the differences are sent.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const SECTIONS = [
  ["title", "Title", 30],
  ["shortDescription", "Short description", 80],
  ["fullDescription", "Full description", 4000],
];
// The screenshot size each Play slot takes. Play's API has no desktop (Chromebook) slot.
const SLOTS = {
  phoneScreenshots: "1080x1920",
  sevenInchScreenshots: "1080x1920",
  tenInchScreenshots: "1536x2048",
};
const MAX_SCREENSHOTS = 8;

export function parseListing(md) {
  const out = {};
  for (const [key, heading, max] of SECTIONS) {
    const text = md.split(/^## /m).find((s) => s.split("\n")[0].trim() === heading);
    const value = text?.slice(text.indexOf("\n")).trim();
    if (!value) throw new Error(`no "## ${heading}" text`);
    const length = [...value].length;
    if (length > max) throw new Error(`${heading} has ${length} characters (${max} at most)`);
    out[key] = value;
  }
  return out;
}

function image(file) {
  return { file, sha256: createHash("sha256").update(readFileSync(file)).digest("hex") };
}

// The video in youtube.md's table row for this language, if there is one.
function video(gameDir, lang) {
  const file = join(gameDir, "docs", "store", "youtube.md");
  if (!existsSync(file)) return undefined;
  const row = readFileSync(file, "utf8").split("\n").find((l) => l.split("|")[1]?.trim() === lang);
  return row?.match(/https:\/\/\S+/)?.[0];
}

// Screenshots are <lang>-<W>x<H>-<n>-<scene>.png, n being their place in the store.
function screenshots(dir, lang) {
  const found = readdirSync(dir)
    .filter((f) => f.endsWith(".png"))
    .map((name) => {
      const m = name.startsWith(`${lang}-`) && name.slice(lang.length + 1).match(/^(\d+x\d+)-(\d+)-.+\.png$/);
      if (!m) throw new Error(`${join(dir, name)}: expected ${lang}-<W>x<H>-<n>-<scene>.png`);
      return { name, size: m[1], n: Number(m[2]) };
    })
    .sort((a, b) => a.n - b.n);
  const slots = {};
  for (const [slot, size] of Object.entries(SLOTS)) {
    const files = found.filter((f) => f.size === size);
    if (!files.length) throw new Error(`${lang}: no ${size} screenshots for ${slot}`);
    if (files.length > MAX_SCREENSHOTS) throw new Error(`${lang}: ${slot} has ${files.length} images (${MAX_SCREENSHOTS} at most)`);
    slots[slot] = files.map((f) => image(join(dir, f.name)));
  }
  return slots;
}

// Every language's texts and images. A language may have no images of its own: Play then shows
// the default language's. The icon is one for all, so it goes with the default language.
export function readListings(gameDir, defaultLanguage, langs) {
  const docs = join(gameDir, "docs", "store");
  const all = readdirSync(docs).flatMap((f) => f.match(/^listing\.(.+)\.md$/)?.[1] ?? []).sort();
  for (const lang of langs ?? []) {
    if (!all.includes(lang)) throw new Error(`missing ${join(docs, `listing.${lang}.md`)}`);
  }
  return (langs ?? all).map((lang) => {
    let text;
    try {
      text = parseListing(readFileSync(join(docs, `listing.${lang}.md`), "utf8"));
    } catch (e) {
      throw new Error(`listing.${lang}.md: ${e.message}`);
    }
    const link = video(gameDir, lang);
    if (link) text.video = link;
    const store = join(gameDir, "build", "store");
    const shots = join(store, "screenshots", lang);
    const images = {};
    if (lang === defaultLanguage) {
      for (const f of [join(store, "icon-512.png"), join(store, `feature-${lang}.png`), shots]) {
        if (!existsSync(f)) throw new Error(`${lang}: missing ${f}; render it with the game's tools/store.sh`);
      }
      images.icon = [image(join(store, "icon-512.png"))];
    }
    const feature = join(store, `feature-${lang}.png`);
    if (existsSync(feature)) images.featureGraphic = [image(feature)];
    if (existsSync(shots)) Object.assign(images, screenshots(shots, lang));
    return { lang, text, images };
  });
}

// What to send: per language, the whole text (Play replaces it as one) with the fields that
// differ, and the image slots whose files or order differ. Nothing is ever removed from Play.
export function listingChanges(local, remote) {
  return local.flatMap(({ lang, text, images }) => {
    const there = remote[lang];
    const fields = Object.keys(text).filter((k) => text[k] !== there?.text[k]);
    const changed = Object.fromEntries(
      Object.entries(images).filter(([slot, files]) => files.map((f) => f.sha256).join() !== (there?.images[slot] ?? []).join()),
    );
    if (!fields.length && !Object.keys(changed).length) return [];
    return [{ lang, isNew: !there, fields, text: { ...there?.text, ...text }, images: changed }];
  });
}
