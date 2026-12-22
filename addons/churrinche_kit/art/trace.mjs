// Helpers for drawing from a photo (Node 18+, no packages): a silhouette is a list of points read off
// the photo's measuring grid (the kit's tools/art/trace-grid.mjs), smoothed into path data that
// engraving.mjs can parse. The method is in the portfolio design's Art direction section; the worked
// examples are in the kit's tools/art/traced-study.mjs.
import { PAPER, clamp, fmt } from "./engraving.mjs";

/**
 * Path data through every point, as smooth curves. A point is [x, y], or [x, y, "c"] for a sharp
 * corner (a bill's tip, a hoof). Closed by default.
 */
export function smoothPath(points, closed = true) {
  const n = points.length;
  const at = (i) => (closed ? points[(i + n) % n] : points[clampIndex(i, n)]);
  let d = `M${fmt(points[0][0])},${fmt(points[0][1])}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const before = at(i - 1), from = at(i), to = at(i + 1), after = at(i + 2);
    const leave = from[2] ? [0, 0] : [(to[0] - before[0]) / 6, (to[1] - before[1]) / 6];
    const arrive = to[2] ? [0, 0] : [(after[0] - from[0]) / 6, (after[1] - from[1]) / 6];
    d +=
      `C${fmt(from[0] + leave[0])},${fmt(from[1] + leave[1])}` +
      ` ${fmt(to[0] - arrive[0])},${fmt(to[1] - arrive[1])} ${fmt(to[0])},${fmt(to[1])}`;
  }
  return closed ? d + "Z" : d;
}

const clampIndex = (i, n) => Math.max(0, Math.min(n - 1, i));

/**
 * Maps photo points into the drawing: (x, y) is the photo point that lands on the drawing's origin.
 * mirror flips left and right, for a photo that faces the other way.
 */
export function frame({ scale, x, y, mirror = false }) {
  const at = (px, py) => [(mirror ? x - px : px - x) * scale, (py - y) * scale];
  return {
    scale,
    at,
    points: (list) => list.map(([px, py, corner]) => (corner ? [...at(px, py), corner] : at(px, py))),
    inverse: (dx, dy) => [mirror ? x - dx / scale : dx / scale + x, dy / scale + y],
  };
}

/** A soft spot of light or dark: 1 at its centre, fading out over (rx, ry). */
export const spot = (x, y, cx, cy, rx, ry) => Math.exp(-(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2));

/** Drawing helpers in photo units, for a Drawing: every point, centre and radius goes through the frame. */
export function tracer(dr, ink, f) {
  const path = (points, closed = true) => smoothPath(f.points(points), closed);
  return {
    path,
    lines: (cx, cy, r0, r1, a0, a1, sp) => ({ circles: f.at(cx, cy), r0: r0 * f.scale, r1: r1 * f.scale, a0, a1, sp }),
    stroke: (points, w) => dr.line(path(points, false), ink, w),
    light: (points, w) => dr.path(path(points, false), { fill: "none", stroke: PAPER, "stroke-width": w, "stroke-linecap": "round" }),
    /** A shape in solid ink: a crest, a bill's tip, an open mouth. */
    solid: (points) => dr.path(path(points), { fill: ink, stroke: ink, "stroke-width": 0.8 * dr.L.ln, "stroke-linejoin": "round" }),
    /**
     * One traced part: paper, engraving, outline; returns its path. tone(x, y, X, Y) gets photo and
     * drawing units; null leaves it bare. halo is a rim of paper that lifts it off a dark part.
     */
    part(points, tone, family, { outline = 2, halo = 0 } = {}) {
      const d = path(points);
      if (halo) dr.path(d, { fill: PAPER, stroke: PAPER, "stroke-width": halo * dr.L.ln, "stroke-linejoin": "round" });
      dr.path(d, { fill: PAPER });
      if (tone) dr.engrave(d, ink, (X, Y) => clamp(tone(...f.inverse(X, Y), X, Y)), family);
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
