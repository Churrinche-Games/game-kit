import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parsePath, inside, Drawing, FULL, SIMPLE, PAPER } from "../../addons/churrinche_kit/art/engraving.mjs";
import { smoothPath, frame, spot, tracer } from "../../addons/churrinche_kit/art/trace.mjs";
import { page } from "../../tools/art/traced-study.mjs";
import { jpegSize, grid, number } from "../../tools/art/trace-grid.mjs";

const SQUARE = [[0, 0], [100, 0], [100, 100], [0, 100]];

test("a smooth closed path goes through its points and the engraving library can read it", () => {
  const [poly] = parsePath(smoothPath(SQUARE));
  for (const [x, y] of SQUARE) assert.ok(poly.some(([a, b]) => Math.hypot(a - x, b - y) < 0.01));
  assert.ok(inside([poly], 50, 50));
});

test("corner points stay sharp, the others bulge", () => {
  const sharp = parsePath(smoothPath(SQUARE.map(([x, y]) => [x, y, "c"])));
  const round = parsePath(smoothPath(SQUARE));
  assert.ok(!inside(sharp, 50, -3));
  assert.ok(inside(round, 50, -3));
});

test("an open path is not closed", () => {
  const d = smoothPath(SQUARE, false);
  assert.ok(!d.endsWith("Z"));
  assert.equal(d.match(/C/g).length, 3);
});

test("a frame maps photo points to the drawing and back", () => {
  for (const mirror of [false, true]) {
    const f = frame({ scale: 0.5, x: 20, y: 10, mirror });
    const [x, y] = f.inverse(...f.at(80, 60));
    assert.ok(Math.abs(x - 80) < 1e-9 && Math.abs(y - 60) < 1e-9);
  }
  assert.deepEqual(frame({ scale: 0.5, x: 20, y: 10 }).at(80, 60), [30, 25]);
  assert.deepEqual(frame({ scale: 0.5, x: 200, y: 10, mirror: true }).at(80, 60), [60, 25]);
});

test("a frame keeps the corner marks", () => {
  assert.deepEqual(frame({ scale: 2, x: 0, y: 0 }).points([[1, 2, "c"], [3, 4]]), [[2, 4, "c"], [6, 8]]);
});

// Start of image, a 4-byte segment to skip, then the size segment: 300 high, 400 wide.
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 4, 1, 2, 0xff, 0xc0, 0, 11, 8, 1, 44, 1, 144, 1, 1, 17, 0]);

test("reads a JPEG's size", () => {
  assert.deepEqual(jpegSize(JPEG), [400, 300]);
  assert.throws(() => jpegSize(Buffer.from("not a photo")), /not a JPEG/);
});

test("the grid is 500 units wide, crops, and draws outlines", () => {
  const svg = grid(JPEG, { crop: [0.25, 0, 0.5, 1], shapes: [SQUARE] });
  assert.match(svg, /viewBox="0 0 500 750"/);
  assert.ok(svg.includes(smoothPath(SQUARE)));
});

test("the grid's numbers are drawn as lines: Godot's SVG renderer skips text", () => {
  const svg = grid(JPEG);
  assert.ok(!svg.includes("<text"));
  assert.ok(svg.includes(number(40, 42, 2)));
  assert.notEqual(number(10, 0, 0), number(11, 0, 0));
});

test("the study page is what its script writes", () => {
  assert.equal(readFileSync(new URL("../../tools/art/traced-study.html", import.meta.url), "utf8"), page());
});

test("a spot is 1 at its centre and fades out", () => {
  assert.equal(spot(5, 5, 5, 5, 10, 10), 1);
  assert.ok(spot(40, 5, 5, 5, 10, 10) < 0.01);
});

function traced(level, draw) {
  const dr = new Drawing(level);
  draw(tracer(dr, "#123456", frame({ scale: 0.5, x: 0, y: 0 })));
  return dr.items;
}

test("a traced part is paper, then engraving, then outline, in the drawing's units", () => {
  const items = traced(FULL, (t) => {
    const d = t.part(SQUARE, () => 0.8, t.lines(50, -200, 200, 320, 1, 2.2, 2.5));
    assert.equal(d, smoothPath(frame({ scale: 0.5, x: 0, y: 0 }).points(SQUARE)));
  });
  assert.equal(items.length, 3);
  assert.ok(items[0].includes(`fill="${PAPER}"`));
  assert.ok(items[1].includes('fill="#123456"'));
  assert.ok(items[2].includes('fill="none"'));
});

test("a part can go without engraving or outline, and with a halo", () => {
  assert.equal(traced(FULL, (t) => t.part(SQUARE, null, null, { outline: 0 })).length, 1);
  assert.equal(traced(FULL, (t) => t.part(SQUARE, null, null, { halo: 3 })).length, 3);
});

test("the eye has its own size at each level", () => {
  const eye = (level) => traced(level, (t) => t.eye(10, 10, 3, 5))[1];
  assert.match(eye(FULL), / r="3"/);
  assert.match(eye(SIMPLE), / r="5"/);
});
