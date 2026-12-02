# Gameplay clip

Every game gets one short gameplay clip, made by script like the screenshots. One portrait file
serves both the Google Play preview video and YouTube Shorts (and anywhere else short vertical
video goes: Reels, TikTok, the itch.io page).

Why: small games get found through short clips, not through the developer's own posts (Slotbound,
2026: its own Reddit and Threads posts did nothing; YouTubers and short videos did). And Play
says a game "requires a preview video to be shown in certain parts of Google Play".

Status: these are the rules. The recorder that makes the clip from a game is not built yet (see
[studio-todo.md](studio-todo.md)); until it is, a clip is made by hand following them.

## The clip

| Thing | Rule | Why |
|---|---|---|
| Orientation | Portrait, **1080×1920** (9:16), filling the frame: no black bars | Our games are portrait. Play supports portrait and forbids side bars on it; Shorts are vertical. |
| Length | **15–30 s**; the core moment within the first **3 s** | Play autoplays only the first 30 s, muted. Play wants real gameplay within 10 s; a scroller decides sooner. |
| Content | At least 80% real gameplay from the actual build. A title card only at the very end, if at all | Play's guideline; it is also what sells the game. |
| What it shows | The game's **core moment** (from its design doc) several times, ending on a payoff (a win, a merge, the fireworks) | The clip is the core moment's test: if it doesn't read in 15 s, the moment needs work. |
| Hands | No fingers or devices on screen | Play's guideline. |
| Text on screen | Few short captions, rioplatense Spanish and English versions. No "Download now", "Best", "#1" or similar claims | Play forbids calls to action and performance claims; captions because it autoplays muted. |
| Sound | The game's own music and effects only (they are ours, CC BY-NC) | No copyrighted music: Play needs ads off, and claimed music can block that. |
| Frame rate | 30 fps, H.264 MP4 | Plays everywhere. |
| Determinism | Seeded and scripted, so rerunning the recorder gives the same clip | Like the art and sound: reproducible, made in code. |
| Store builds | Never shows donation links or wording | The Play rule; the clip goes on Play. |

## Where it goes

- **Google Play:** one YouTube URL per listing language (es-419 and en-US) in the "Preview video"
  field. The video must be **public or unlisted, ads off, not age-restricted, embeddable**. Paste
  the plain video URL: no playlist, channel, or timecode. The feature graphic becomes its cover
  image. Play's page doesn't say whether a Shorts URL is accepted: upload the Play copy as a
  normal (unlisted) video and post the Shorts copy separately.
- **YouTube Shorts:** the same file. Vertical and up to 3 minutes counts as a Short.
- **itch.io:** the game page's trailer field takes a YouTube link.

Check Play's rules again before each launch: [Add preview assets](https://support.google.com/googleplay/android-developer/answer/9866151).

## How it will be made (for the recorder)

Godot's Movie Maker records a scene at a fixed frame rate regardless of the machine's speed:
`$GODOT --write-movie build/clip/frames.avi --fixed-fps 30 <demo scene>` (it needs a window, not
`--headless`). A demo scene plays the game from a fixed seed with scripted inputs. `ffmpeg`
(installed via Homebrew) converts the AVI to an H.264 MP4 at 1080×1920. Output goes in
`build/store/clip-<lang>.mp4`, next to the screenshots.
