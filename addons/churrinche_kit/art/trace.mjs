// Helpers for drawing from a photo (Node 18+, no packages): a silhouette is a list of points read off
// the photo's measuring grid (the kit's tools/art/trace-grid.mjs), smoothed into path data that
// engraving.mjs can parse. The method is in the portfolio design's Art direction section; the worked
// examples are in the kit's tools/art/traced-study.mjs.
import { fmt } from "./engraving.mjs";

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
