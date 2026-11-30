// What a release will do: the steps (with what's already done) and the summary Juan approves.
import { LANGUAGES, NOTES_LIMIT } from "./notes.mjs";

export const TRACKS = ["production", "beta", "alpha", "internal"];
export const ITCH_USER = "churrinche-games";
export const itchTarget = (slug) => `${ITCH_USER}/${slug}:web`;
export const itchPage = (slug) => `https://${ITCH_USER}.itch.io/${slug}`;
export const playPage = (pkg) => `https://play.google.com/store/apps/details?id=${pkg}`;
export const webZipName = (slug, version) => `${slug}-web-${version}.zip`;
export const testingName = (version, track, code) => `${version}-${track}.${code}`;

const LABELS = {
  bump: "bump and commit",
  build: "build (signed bundle, web)",
  play: "Google Play",
  itch: "itch.io",
  tag: "tag",
  push: "push",
  release: "GitHub Release",
};

export function stepsFor(facts) {
  const d = facts.done;
  if (facts.track !== "production") {
    return [
      { id: "build", label: "build (signed bundle)", done: false },
      { id: "play", label: LABELS.play, done: false },
    ];
  }
  const done = { ...d, build: d.play && d.itch && d.release };
  return ["bump", "build", "play", "itch", "tag", "push", "release"].map((id) => ({ id, label: LABELS[id], done: done[id] }));
}

export function summary(facts) {
  const { game, version, track, current, code } = facts;
  const production = track === "production";
  const name = production ? version : testingName(version, track, code);
  const steps = stepsFor(facts);
  const lines = [`Publish ${game.name} ${name} (code ${code}), from ${game.dir}`, ""];
  const presets = current.presetNames.join(", ");
  if (production) {
    lines.push(`  Version   ${current.versionName} (code ${current.code}) -> ${version} (code ${code}), in presets: ${presets}`);
    lines.push(`  Play      ${game.pkg}, track: production (Google reviews it, then all players get it)`);
    lines.push(`  itch.io   ${itchTarget(game.slug)}, user version ${version}`);
    lines.push(`  GitHub    ${game.repo}: push main and tag v${version}, Release v${version} + ${webZipName(game.slug, version)}`);
    lines.push("", "  Commits to push:");
    for (const c of facts.commitsToPush) lines.push(`    ${c}`);
    if (!facts.done.bump) lines.push("    (the version bump commit)");
    if (!facts.commitsToPush.length && facts.done.bump) lines.push("    (none)");
  } else {
    lines.push(`  Version   ${name} (code ${code}), for this build only: presets restored, not committed`);
    lines.push(`  Play      ${game.pkg}, track: ${track} (testers only)`);
  }
  lines.push("");
  const langs = LANGUAGES.filter((l) => facts.notes[l]);
  if (!langs.length) lines.push("  Release notes: none");
  for (const lang of langs) {
    const text = facts.notes[lang];
    lines.push(`  Release notes (${lang}, ${[...text].length}/${NOTES_LIMIT}):`);
    for (const l of text.split("\n")) lines.push(`    ${l}`);
  }
  lines.push("", `  Steps: ${steps.map((s, i) => `${i + 1} ${s.label}`).join("  ")}`);
  const already = steps.map((s, i) => (s.done ? `${i + 1} ${s.label}` : null)).filter(Boolean);
  if (already.length) lines.push(`  Already done: ${already.join(", ")}`);
  return lines.join("\n");
}
