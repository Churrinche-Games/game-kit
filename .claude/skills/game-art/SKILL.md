---
name: game-art
description: Use when a Churrinche game needs drawings made, changed or approved (animals, plants, icon, board art, store graphics), or when Juan says a drawing looks wrong, isn't recognizable or doesn't match.
---

# Game art

Every subject is traced from a real photo and then engraved in code, with the kit's art engine. **Read the Art direction section of `~/src/game-kit/docs/superpowers/specs/2026-11-21-portfolio-design.md` first:** it has the rules. Worked examples: `~/src/game-kit/tools/art/traced-study.mjs` (its page, `traced-study.html`, is the reference look), `~/src/teros/tools/art/birds.mjs` and `~/src/acequias/tools/art/condor.mjs`.

## The engine

- `addons/churrinche_kit/art/trace.mjs`: `smoothPath` (points to a smooth outline), `frame` (photo to drawing, with mirroring), `tracer` (draws traced parts, solid shapes, strokes and the eye in photo units), `spot` (soft light or shade).
- `addons/churrinche_kit/art/engraving.mjs`: `Drawing`, `engrave`, the `FULL` and `SIMPLE` levels.
- `~/src/game-kit/tools/art/trace-grid.mjs`: a numbered grid over a photo to read points from; with `--shapes`, the outlines over the photo. `render_svg.gd` beside it makes PNGs.

If a game's kit has no `art/trace.mjs`, or it has no `tracer`, sync the kit first.

## Steps

1. **Find a photo: CC0 or public domain only.** iNaturalist is the best source for wild species:
   `https://api.inaturalist.org/v1/observations?taxon_name=<Latin name>&photo_license=cc0&quality_grade=research&order_by=votes&per_page=200` (check each photo's own `license_code`; swap `square` for `original` in its URL). Then Wikimedia Commons with `haslicense:unrestricted`. Look at many on one contact sheet: **the pose decides more than the drawing does.** Upright, whole, sharp, with its markings visible.
2. **Trace** with the grid, one point list per part (body, wing, markings, bill).
3. **Check the outlines over the photo**, whole body, before engraving.
4. **Engrave**, then look at it at 200, 80, 56 and 40 px and **on the game's real background**, next to the drawings it will live with.
5. **Show Juan** the photo, the outlines and the result, and say which parts were drawn by eye. A drawing isn't done until they say so.
6. Put the photo's source and license in the script. Don't commit the photo.

## What we learned

- Shortening the neck or legs, or enlarging the head past 25%, turns it into another animal (the first guanacos were dogs).
- A tall animal's face is lost in a board cell: draw it from the chest up there (Teros' scream).
- Thin legs vanish on dark ground.
- Fluffy outlines need straight steps, not curves: thousands of points make `engrave` very slow. Draw each picture once and reuse it in review sheets.
- An icon is a close crop of the head, checked inside the round Android mask.

## Released games

Bichoku, Moneditas and Comealfajores keep their round, earlier look (`engraving-study.html`). A new drawing for one of them matches that look; don't redraw them unless Juan asks. Teros mixes both on purpose: traced adults, a round chick.
