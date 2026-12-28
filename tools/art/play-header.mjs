// The header of the studio's Google Play developer page: animals and plants from the released games,
// each in its own ink, in a pattern on paper. macOS (sips); needs the games' repos beside the kit.
//   node tools/art/play-header.mjs    writes docs/brand/play-header-4096x2304.jpg
// Play shows the whole image on phones and about the middle 60% of its height on a computer, with the
// logo and the name right below: so two whole rows sit in that middle, and there is no text here.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { PAPER } from "../../addons/churrinche_kit/art/engraving.mjs";

const KIT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const GODOT = process.env.GODOT ?? "/Applications/Godot.app/Contents/MacOS/Godot";
const OUT = join(KIT, "docs/brand/play-header-4096x2304.jpg");
const MAX_BYTES = 2_000_000; // the Console: JPEG or 24-bit PNG, 4096x2304, up to 2 MB
const W = 2048, H = 1152; // drawing units; the image is twice as big
const COLUMN = W / 6, ROW = 330;

// Each drawing: its file in ~/src, and the side of the square it fits in.
const ART = {
  churrinche: ["game-kit/docs/brand/churrinche.svg", 330],
  ballena: ["bichoku/src/animals/art/ballena-full.svg", 275],
  flamenco: ["bichoku/src/animals/art/flamenco-full.svg", 275],
  guanaco: ["bichoku/src/animals/art/guanaco-full.svg", 275],
  hornero: ["bichoku/src/animals/art/hornero-full.svg", 240],
  lobo: ["bichoku/src/animals/art/lobo_marino-full.svg", 275],
  pinguino: ["bichoku/src/animals/art/pinguino-full.svg", 275],
  yacare: ["bichoku/src/animals/art/yacare-full.svg", 300],
  yaguarete: ["bichoku/src/animals/art/yaguarete-full.svg", 275],
  carpincho: ["comealfajores/src/art/carpincho-idle.svg", 275],
  alfajor: ["comealfajores/src/art/alfajor-triple.svg", 220],
  chick: ["teros/src/birds/art/chick-full.svg", 235],
  flower: ["teros/src/birds/art/flower-full.svg", 200],
  tero: ["teros/src/birds/art/tero-calm-full.svg", 275],
  condor: ["acequias/src/art/condor.svg", 300],
  flying: ["acequias/src/art/condor-flying.svg", 300],
  grapes: ["acequias/src/art/bunch.svg", 260],
  leaf: ["acequias/src/art/leaf.svg", 215],
  llama: ["telar/src/art/llama.svg", 295],
};
// Even rows start on the left edge, odd ones half a column in.
const ROWS = [
  ["leaf", "lobo", "hornero", "ballena", "yaguarete", "flying", "guanaco"],
  ["llama", "flower", "carpincho", "churrinche", "grapes", "tero"],
  ["flamenco", "condor", "chick", "yacare", "pinguino", "yaguarete", "leaf"],
  ["grapes", "tero", "ballena", "alfajor", "llama", "flower"],
];

function place(name, cx, cy) {
  const [file, side] = ART[name];
  const svg = readFileSync(join(KIT, "..", file), "utf8");
  const [x, y, w, h] = svg.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number);
  const scale = side / Math.max(w, h);
  const body = svg
    .replace(/^[\s\S]*?<svg[^>]*>/, "")
    .replace(/<\/svg>\s*$/, "")
    .replace(/<rect x="0" y="0" width="100%"[^>]*\/>/, ""); // the logo's own paper
  return `<g transform="translate(${cx - (x + w / 2) * scale} ${cy - (y + h / 2) * scale}) scale(${scale})">${body}</g>`;
}

const drawings = ROWS.flatMap((row, j) =>
  row.map((name, i) => place(name, (i + (j % 2 ? 0.5 : 0)) * COLUMN, H / 2 + (j - 1.5) * ROW)),
);
const temp = mkdtempSync(join(tmpdir(), "play-header-"));
try {
  const svg = join(temp, "header.svg"), png = join(temp, "header.png");
  writeFileSync(
    svg,
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">` +
      `<rect width="${W}" height="${H}" fill="${PAPER}"/>${drawings.join("\n")}</svg>`,
  );
  execFileSync(GODOT, ["--headless", "--path", KIT, "-s", "tools/art/render_svg.gd", "--", svg, png, String(W * 2)], { stdio: "inherit" });
  // The best quality that fits.
  let quality = 90;
  do {
    execFileSync("sips", ["-s", "format", "jpeg", "-s", "formatOptions", String(quality), png, "--out", OUT], { stdio: "ignore" });
    quality -= 5;
  } while (statSync(OUT).size > MAX_BYTES && quality >= 30);
  if (statSync(OUT).size > MAX_BYTES) throw new Error("the header doesn't fit in 2 MB");
  console.log(`wrote ${OUT}, ${statSync(OUT).size} bytes, quality ${quality + 5}`);
} finally {
  rmSync(temp, { recursive: true });
}
