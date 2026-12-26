# A game's first Google Play release

The Play Console forms for a new game, in the order the Console asks for them (as of 2026-12-01).
Each field says what to enter and where the game repo keeps it. After the first release, updates go
through the publishing tool (the `release-game` skill), not this guide.

Before you start, these should already be done (they're in the game's `docs/release-checklist.md`):

- The game's repo is public on GitHub.
- The privacy policy is live at `https://churrinche-games.github.io/<slug>/privacy/`. Play checks
  that it loads.
- `tools/store.sh` has rendered `build/store/` with the current art.
- The listing texts are in `docs/store/listing.es-419.md` and `docs/store/listing.en-US.md`.

## 1. App details

| Field | Enter | From |
|---|---|---|
| App name | The es-419 title (30 characters at most) | `docs/store/listing.es-419.md`, Title |
| Package name | `com.churrinche.<slug>`; click Check availability. It can never change. | `export_presets.cfg`, `package/unique_name` |
| Default language | Español (Latinoamérica), es-419 | studio default |
| App or game | Game | |
| Free or paid | Free. A free app can never become paid. | studio rule |
| Declarations | Tick both: the Developer Program Policies and the US export laws | |

## 2. Set up your app

| Field | Enter |
|---|---|
| Privacy policy URL | `https://churrinche-games.github.io/<slug>/privacy/` |
| Sign-in details (App access) | All functionality is available without special access |
| Ads | No, the app does not contain ads |
| Content rating | Email `churrinchegames@gmail.com`; category All Other App Types (or Game, if offered). Answer **No** to every question: violence, fear, sexuality, language, controlled substances, crude humour, gambling or simulated gambling, user interaction or sharing, shares location, digital purchases. Check the game's design spec for anything that changes an answer. |
| Target audience | 13+ (13–15, 16–17, 18+). Not designed for children: the Families policy brings extra review. Appeal to children: No. |
| Data safety | Does the app collect or share any of the required user data types? **No.** Everything else follows from that. |
| Government apps | No |
| Financial features | None. My app doesn't provide any financial features. |
| Health | None. My app doesn't have any health features. |

Others the Console may add for some apps: News app (No), COVID-19 apps (not one), Advertising ID
(No, the app doesn't use it). Our games have no internet permission, ads or analytics, so all of these
are no.

## 3. Manage how your app is organized and presented

### Category and contact details (Store settings)

| Field | Enter |
|---|---|
| App or game | Game |
| Category | The game's genre (Bichoku and Moneditas: Puzzle) |
| Tags | Up to five from the Console's list, e.g. Puzzle, Casual. Offline and Single player aren't offered as tags. |
| Email | `churrinchegames@gmail.com` |
| Phone | Leave empty |
| Website | `https://churrinche-games.github.io` |
| External marketing | Leave on (the default) |

### Store listing

Claude can fill all of this in, in every language, once the app exists in the Console (before its
first release too): `node tools/publish/listing.mjs ~/src/<game> --plan`, Juan's yes, then the run.
It reads `docs/store/listing.<lang>.md`, the links in `docs/store/youtube.md` and the images in
`build/store/`, and sends only what differs. Adding a language is adding its `listing.<lang>.md`;
without images of its own it shows the default language's. It leaves the changes in Publishing
overview; `--review` sends them for review, with everything else waiting there. For a new app Play can't leave changes
unsent and the tool stops; use `--review` ONLY while Publishing overview says the review is locked (setup
unfinished, no bundle), so before the rating form and the release. Left for the Console: the desktop
screenshots and the "made with AI" tick. Save and close the listing page in the Console before a run.

By hand: fill the default language (es-419), then **Manage translations › Add your own translations**
(en-US) and fill that one too. Texts from `docs/store/listing.<lang>.md`; images from
`build/store/` (`tools/store.sh`).

| Field | es-419 | en-US |
|---|---|---|
| App name | Title | Title |
| Short description (80 max) | Short description | Short description |
| Full description (4000 max) | Full description | Full description |
| App icon, 512×512 | `icon-512.png` (one for both) | same |
| Feature graphic, 1024×500 | `feature-es-419.png` | `feature-en-US.png` |
| Phone screenshots | `screenshots/es-419/es-419-1080x1920-*` | `screenshots/en-US/…` |
| 7-inch tablet | `es-419-1080x1920-*` again | same |
| 10-inch tablet | `es-419-1536x2048-*` | same |
| Desktop (Chromebook), 16:9, each side ≥ 1080 px | `es-419-1920x1080-*` | same |
| Video | The game's es-419 clip on YouTube, if it has one ([gameplay-clip.md](gameplay-clip.md)); else empty | The en-US clip |

Screenshots are named `<lang>-<W>x<H>-<n>-<scene>.png` (`es-419-1080x1920-1-stack.png`), inside
`screenshots/<lang>/`: `n` is the order they go in the store, from 1, so sorting by name sorts them.
Every new game's `tools/shots/screenshots.gd` names them this way, and its
`tests/release/test_store_assets.sh` checks it (copy both from Comealfajores). Bichoku and Moneditas
still have the older `<W>x<H>-<scene>.png`; change them when their screenshots are next rendered.

Tick that the store assets were **made with AI**.

In the listing page: **Next**, then "Label assets as created or edited using AI", tick every picture, "Label assets
and submit", and then **Save**: without that last Save the pictures added by hand are lost. The Play API has no
desktop screenshots, so those four per language are added here, in the closed "Desktop assets" section. Uploaded
together they land in any order: upload one at a time, or attach them from the library in order.

Play builds never mention donations; the listing tests in each game check this.

## 4. The first bundle and release

1. Claude builds the signed bundle: it asks Juan for the upload key password with a secret prompt
   (file delivery), runs `tools/export.sh aab-release` with the keystore in the environment, and
   deletes the password file right after. The bundle is `build/android/<slug>.aab`.
2. **Testing › Closed testing** (or Production, if the Dashboard allows it: Juan's account predates
   the 12-testers rule). Create a release, upload the `.aab`; Play App Signing is enrolled with this
   upload.
3. Release name: the version (e.g. `0.1.0`). Release notes, es-419 and en-US, from
   `docs/store/release-notes/` if the game has them, otherwise a one-line "Primera versión" / "First
   release".
4. Countries: all.
5. Send for review. Afterwards, record the date and the store URL in the game's release checklist.
