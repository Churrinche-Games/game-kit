// The reference for the traced engraving style (portfolio design, Art direction): the Magellanic
// penguin and the hornero, as adults, traced from photos. Approved by Juan on 2026-12-22.
//   node tools/art/traced-study.mjs    writes tools/art/traced-study.html (committed; open in a browser)
// Photos, both on Wikimedia Commons:
//   penguin  "Península Valdés penguin (Unsplash).jpg", CC0; grid crop 0.42,0.36,0.2,0.52
//   hornero  "Hornero 2.jpg", public domain; whole photo, mirrored before the grid was drawn
// Points are in the grid's units (tools/art/trace-grid.mjs). The hornero's tail tip, feet and far leg
// are not in the photo; they are drawn by eye.
import { writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Drawing, FULL, SIMPLE, PAPER, clamp } from "../../addons/churrinche_kit/art/engraving.mjs";
import { smoothPath, frame } from "../../addons/churrinche_kit/art/trace.mjs";

const PI = Math.PI;
/** A soft spot of light or dark: 1 at its centre, fading out over (rx, ry). */
const spot = (x, y, cx, cy, rx, ry) => Math.exp(-(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2));

/** Drawing helpers in photo units: every point, centre and radius goes through the frame. */
function tracer(dr, ink, f) {
  const path = (points, closed = true) => smoothPath(f.points(points), closed);
  return {
    path,
    lines: (cx, cy, r0, r1, a0, a1, sp) => ({ circles: f.at(cx, cy), r0: r0 * f.scale, r1: r1 * f.scale, a0, a1, sp }),
    stroke: (points, w) => dr.line(path(points, false), ink, w),
    light: (points, w) => dr.path(path(points, false), { fill: "none", stroke: PAPER, "stroke-width": w, "stroke-linecap": "round" }),
    /** One traced part: paper, engraving, outline. halo is a rim of paper that lifts it off a dark part. */
    part(points, tone, family, { outline = 2, halo = 0 } = {}) {
      const d = path(points);
      if (halo) dr.path(d, { fill: PAPER, stroke: PAPER, "stroke-width": halo * dr.L.ln, "stroke-linejoin": "round" });
      dr.path(d, { fill: PAPER });
      dr.engrave(d, ink, (X, Y) => clamp(tone(...f.inverse(X, Y), X, Y)), family);
      if (outline) dr.outline(d, ink, outline);
      return d;
    },
    /** The dot eye at true size, a little bigger in the simple level so it still reads. */
    eye(x, y, full, simple) {
      const [ex, ey] = f.at(x, y), r = dr.L.simple ? simple : full;
      dr.circle(ex, ey, r * 1.45, { fill: PAPER });
      dr.circle(ex, ey, r, { fill: ink });
      dr.circle(ex + r * 0.34, ey - r * 0.36, r * 0.32, { fill: PAPER });
    },
  };
}

export const PENGUIN_SHAPES = {
  body: [
    [82, 53], [90, 47], [104, 46], [126, 52], [152, 61], [165, 54], [182, 52], [206, 58],
    [236, 70], [256, 87], [269, 112], [278, 145], [282, 190], [292, 235], [303, 290], [317, 340],
    [327, 390], [333, 440], [335, 490], [340, 540], [350, 578], [370, 588], [400, 592], [420, 620],
    [408, 644], [370, 650], [300, 652], [220, 650], [195, 642], [150, 630], [133, 615], [122, 580],
    [115, 520], [105, 470], [95, 410], [89, 350], [89, 300], [95, 235], [102, 190], [113, 164],
    [138, 142], [131, 120], [124, 96], [106, 81], [89, 69],
  ],
  belly: [
    [60, 186], [106, 188], [120, 200], [140, 215], [153, 235], [159, 260], [164, 290], [168, 320],
    [171, 352], [185, 400], [203, 455], [214, 482], [218, 520], [212, 560], [205, 592], [196, 620],
    [202, 660], [60, 680],
  ],
  chest: [
    [113, 166], [123, 155], [150, 177], [178, 198], [191, 223], [197, 250], [197, 268], [186, 284],
    [178, 288], [181, 266], [180, 244], [172, 223], [156, 205], [135, 190], [120, 178],
  ],
  side: [
    [241, 319], [256, 327], [270, 350], [275, 380], [270, 406], [259, 428], [257, 470], [253, 520],
    [252, 570], [244, 610], [224, 648], [206, 648], [213, 620], [226, 588], [232, 550], [240, 500],
    [238, 460], [242, 425], [251, 398], [256, 370], [251, 342],
  ],
  face: [
    [186, 66], [210, 76], [238, 90], [254, 108], [263, 135], [262, 162], [248, 177], [225, 175],
    [200, 166], [170, 154], [139, 143], [170, 147], [200, 156], [230, 157], [243, 145], [242, 124],
    [234, 102], [216, 90], [200, 84],
  ],
  flipper: [
    [197, 303], [193, 330], [176, 355], [158, 380], [147, 410], [142, 455], [147, 500], [160, 530],
    [184, 546], [196, 540], [199, 500], [200, 460], [207, 430], [225, 406], [248, 393], [257, 370],
    [250, 340], [232, 317], [212, 300],
  ],
  farFoot: [
    [145, 608], [90, 616], [55, 622], [46, 631], [56, 636], [145, 626],
  ],
  nearFoot: [
    [200, 626], [140, 624], [75, 638], [42, 648], [42, 656], [60, 660], [120, 656], [200, 652],
  ],
};

export const HORNERO_SHAPES = {
  body: [
    [248, 108], [262, 89], [284, 78], [305, 76], [325, 80], [342, 92], [353, 107], [358, 120],
    [352, 133], [338, 142], [330, 156], [329, 182], [318, 212], [300, 243], [270, 266], [235, 282],
    [200, 289], [172, 286], [152, 275], [138, 256], [122, 238], [90, 226], [90, 200], [130, 172],
    [152, 152], [200, 130], [232, 119],
  ],
  wing: [
    [152, 152], [200, 131], [226, 147], [241, 170], [233, 195], [215, 216], [200, 233], [186, 243],
    [158, 241], [115, 235], [58, 226, "c"], [88, 203], [122, 177],
  ],
  tail: [
    [118, 180], [60, 198], [10, 214], [-20, 225, "c"], [-16, 238, "c"], [20, 232], [70, 224], [118, 214],
  ],
  bill: [
    [350, 116], [372, 123], [388, 133], [399, 145, "c"], [380, 141], [362, 138], [346, 136],
  ],
};

export function penguin(dr, ink) {
  const S = PENGUIN_SHAPES, t = tracer(dr, ink, frame({ scale: 0.297, x: 600, y: -45, mirror: true }));
  const across = t.lines(215, -700, 650, 1420, PI / 2 - 0.5, PI / 2 + 0.5, 2.5);
  t.part(S.farFoot, () => 0.7, across, { outline: 1.6 });
  t.part(S.nearFoot, () => 0.7, across, { outline: 1.6 });
  const belly = t.path(S.belly), marks = [S.face, S.chest, S.side].map((p) => t.path(p));
  const body = t.part(S.body, (x, y, X, Y) => {
    if (dr.inside(belly, X, Y)) { // white, with a thin shade at the front rim
      const rim = 112 - x + (y > 440 ? (y - 440) * 0.11 : 0) + (y < 250 ? (250 - y) * 0.08 : 0);
      return 0.5 * clamp(rim / 22) ** 1.5;
    }
    if (marks.some((m) => dr.inside(m, X, Y))) return 0;
    if (y < 96 && x < 160) return 0.8 - 0.5 * spot(x, y, 115, 58, 34, 5); // bill, lit along the top
    if (y < 180 && x < 246) return 0.93 - 0.55 * spot(x, y, 175, 68, 16, 9); // black face, bare skin by the eye
    if (y > 585 && x > 340) return 0.72; // tail
    const sheen = Math.exp(-(((x - (262 + (y - 200) * 0.09)) / 13) ** 2)) * clamp((y - 170) / 60);
    return 0.84 - 0.34 * sheen; // black back
  }, across, { outline: 0 });
  for (const m of marks) dr.path(m, { fill: PAPER, stroke: ink, "stroke-width": 0.9 * dr.L.ln, "stroke-linejoin": "round" });
  dr.outline(body, ink);
  t.part(S.flipper, (x, y) => {
    const sheen = Math.exp(-(((x - 166) / 7) ** 2)) * clamp((y - 385) / 40) * clamp((525 - y) / 40);
    return 0.86 - 0.5 * spot(x, y, 212, 350, 20, 26) - 0.42 * sheen;
  }, t.lines(200, -300, 560, 900, PI / 2 - 0.5, PI / 2 + 0.5, 2.3), { outline: 1.8, halo: 3.4 });
  if (!dr.L.simple) {
    t.light([[92, 68], [110, 74], [135, 88], [150, 92]], 1.1); // the bill's opening
    t.stroke([[362, 602], [405, 606]], 1);
    t.stroke([[355, 624], [408, 628]], 1);
  }
  t.eye(192, 90, 3.1, 4.4);
}

export function hornero(dr, ink) {
  const S = HORNERO_SHAPES, t = tracer(dr, ink, frame({ scale: 0.455, x: -55, y: -26 }));
  const along = t.lines(70, -330, 380, 760, 0.6, PI / 2 + 0.5, 2.5);
  const feathers = t.lines(-60, -420, 500, 800, 0.6, PI / 2 + 0.3, 2.3);
  for (const [hip, knee, foot] of [[[214, 280], [226, 316], [240, 346]], [[180, 282], [193, 320], [206, 362]]]) {
    t.stroke([hip, knee, foot], 2.6);
    for (const [dx, dy] of [[30, 20], [16, 25], [-22, 8]]) {
      t.stroke([foot, [foot[0] + dx * 0.5, foot[1] + dy * 0.35], [foot[0] + dx, foot[1] + dy]], 1.8);
    }
  }
  t.part(S.tail, (x, y) => 0.86 - 0.4 * Math.exp(-(((y - (218 - x * 0.2)) / 3) ** 2)), feathers, { outline: 1.8 });
  t.part(S.bill, (x, y) => (y < 130 + (x - 350) * 0.2 ? 0.25 : 0.7), along, { outline: 1.7 });
  t.part(S.body, (x, y) => {
    let tone = 0.5 - 0.34 * clamp((x * 0.75 + y - 385) / 40); // rufous back, pale breast
    const rim = clamp((Math.hypot((x - 215) / 118, (y - 185) / 104) - 0.72) / 0.3);
    if (y > 170) tone += 0.42 * rim ** 1.6;
    tone += 0.4 * spot(x, y, 318, 88, 38, 15) + 0.38 * spot(x, y, 290, 126, 20, 11); // crown, ear patch
    tone -= 0.5 * spot(x, y, 326, 150, 20, 14) + 0.4 * spot(x, y, 284, 106, 26, 5); // white throat, pale brow
    return clamp(tone, 0.05, 0.92);
  }, along);
  t.part(S.wing, (x, y) => {
    const base = y > 214 ? 0.88 : y > 196 ? 0.7 : 0.6 - 0.3 * spot(x, y, 196, 152, 34, 13);
    return base + 0.2 * clamp((x - 222) / 16);
  }, feathers, { outline: 1.6, halo: 2.6 });
  if (!dr.L.simple) {
    t.light([[92, 221], [150, 222], [205, 214]], 1.5);
    t.light([[84, 214], [140, 208], [214, 198]], 1.5);
    t.light([[118, 190], [165, 180], [226, 176]], 1.5);
  }
  t.stroke([[346, 128], [366, 130], [392, 140]], 1);
  t.eye(317, 121, 3.4, 4.6);
}

/** One subject at one level, as SVG text. */
export function render(draw, ink, level) {
  const dr = new Drawing(level);
  draw(dr, ink);
  return dr.toSvg();
}

export function page() {
  // Each drawing is in the page once, as a symbol; the sizes reuse it.
  const symbol = (id, svg) => svg.replace(/<svg[^>]*>/, `<symbol id="${id}" viewBox="10 20 200 196">`).replace("</svg>", "</symbol>");
  const card = ([name, draw, ink]) => {
    const defs = [["full", FULL], ["simple", SIMPLE]].map(([level, L]) => symbol(`${name}-${level}`, render(draw, ink, L)));
    const cells = [["full", 200], ["full", 80], ["full", 56], ["simple", 40], ["simple", 120]].map(
      ([level, px]) => `<figure><svg width="${px}" height="${px}"><use href="#${name}-${level}"/></svg><figcaption>${level}, ${px} px</figcaption></figure>`,
    );
    return `<h2>${name}</h2><svg width="0" height="0">${defs.join("")}</svg><div class="card">${cells.join("")}</div>`;
  };
  const cards = [["Penguin", penguin, "#2f4a5c"], ["Hornero", hornero, "#b5532a"]].map(card).join("\n");
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Traced engraving study</title>
<style>
body{margin:24px;background:#f1e6d6;color:#4a3b2e;font:15px system-ui}
.card{display:flex;flex-wrap:wrap;gap:20px;align-items:flex-end}
figure{margin:0;text-align:center}figcaption{font-size:12px}
</style></head><body>
<h1>Traced engraving study</h1>
<p>Generated by tools/art/traced-study.mjs. The rules: portfolio design, Art direction.</p>
${cards}
</body></html>
`;
}

const here = fileURLToPath(import.meta.url);
if (process.argv[1] && resolve(process.argv[1]) === here) writeFileSync(join(dirname(here), "traced-study.html"), page());
