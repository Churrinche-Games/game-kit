// A photo with a measuring grid over it, to read a silhouette's points from, and to check the traced
// outlines against the photo. Writes an SVG; make it a PNG to look at:
//   $GODOT --headless --path . -s tools/art/render_svg.gd -- <in.svg> <out.png> 1000
// Usage:
//   node tools/art/trace-grid.mjs <photo.jpg> <out.svg> [--crop x,y,w,h] [--shapes <module.mjs>#<export>]
// crop is in fractions of the photo (0..1). Grid units: the crop is 500 wide. The shapes export is an
// object or array of point lists, as smoothPath takes them. Put the output in build/ (ignored).
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { smoothPath } from "../../addons/churrinche_kit/art/trace.mjs";

/** [width, height] from a JPEG's frame header. */
export function jpegSize(bytes) {
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) throw new Error("not a JPEG");
  let i = 2;
  while (i + 9 <= bytes.length) {
    if (bytes[i] !== 0xff) throw new Error("not a JPEG this can read");
    const marker = bytes[i + 1];
    const isFrame = marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);
    if (isFrame) return [bytes.readUInt16BE(i + 7), bytes.readUInt16BE(i + 5)];
    i += 2 + bytes.readUInt16BE(i + 2);
  }
  throw new Error("not a JPEG this can read");
}

// A digit's strokes, as on a calculator: top, upper left, upper right, middle, lower left, lower right, bottom.
const STROKES = ["M0,0H4", "M0,0V3.5", "M4,0V3.5", "M0,3.5H4", "M0,3.5V7", "M4,3.5V7", "M0,7H4"];
const DIGITS = ["1110111", "0010010", "1011101", "1011011", "0111010", "1101011", "1101111", "1010010", "1111111", "1111011"];

/** A number as strokes, its top left at (x, y): Godot's SVG renderer (render_svg.gd) draws no text. */
export function number(n, x, y) {
  const d = [...String(n)].map((digit, i) =>
    STROKES.filter((_, k) => DIGITS[digit][k] === "1").map((s) => `<path transform="translate(${x + i * 6} ${y})" d="${s}"/>`).join(""));
  return d.join("");
}

/** The grid as SVG text: yellow lines every 100 units, white every 20, numbers every 40. */
export function grid(photo, { crop = [0, 0, 1, 1], shapes = [] } = {}) {
  const [pw, ph] = jpegSize(photo);
  const [cx, cy, cw, ch] = crop;
  const k = 500 / (cw * pw);
  const height = Math.round(ch * ph * k);
  let lines = "", labels = "";
  for (let i = 0; i <= Math.max(500, height); i += 20) {
    const major = i % 100 === 0;
    lines += `<path d="M${i},0V${height}M0,${i}H500" stroke="${major ? "#ff0" : "#fff"}" stroke-width="${major ? 0.9 : 0.4}" opacity="0.7"/>`;
    if (i % 40 === 0) labels += number(i, i + 2, 2) + (i ? number(i, 2, i - 9) : "");
  }
  const outlines = shapes.map((p) => `<path d="${smoothPath(p)}" fill="none" stroke="#0ff" stroke-width="2"/>`).join("");
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="${height * 2}" viewBox="0 0 500 ${height}">` +
    `<image x="${-cx * pw * k}" y="${-cy * ph * k}" width="${pw * k}" height="${ph * k}" href="data:image/jpeg;base64,${photo.toString("base64")}"/>` +
    `${lines}<g fill="none" stroke-linecap="round"><g stroke="#fff" stroke-width="3">${labels}</g><g stroke="#000" stroke-width="1">${labels}</g></g>${outlines}</svg>\n`
  );
}

async function main(args) {
  const files = [], options = {};
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--crop") options.crop = args[++i].split(",").map(Number);
    else if (args[i] === "--shapes") {
      const [file, name] = args[++i].split("#");
      options.shapes = Object.values((await import(pathToFileURL(resolve(file)).href))[name]);
    } else files.push(args[i]);
  }
  if (files.length !== 2) throw new Error("usage: trace-grid.mjs <photo.jpg> <out.svg> [--crop x,y,w,h] [--shapes <module.mjs>#<export>]");
  writeFileSync(files[1], grid(readFileSync(files[0]), options));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main(process.argv.slice(2));
