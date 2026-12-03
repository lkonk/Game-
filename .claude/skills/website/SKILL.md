---
name: website
description: Turns the channel's HTML animations (shorts/*.html) into MP4 videos and publishes a private web page where the user can watch them and download each one. Use when the user runs /website or asks to see, preview, render, export or download a short/animation as a video, or to update the video site with a new short.
---

# /website: render the shorts and publish the video page

The animations live in `shorts/*.html` (1080x1920, GSAP timeline). This skill turns each one into an
MP4 and publishes a page (a claude.ai artifact, private to the user) with a 9:16 player, a gallery
when there are several shorts, and a **Baixar vídeo** button.

`SKILL_DIR` below is this skill's base directory; the repository root is `$SKILL_DIR/../../..`.

## Steps

1. **Render** every short that has no MP4 yet, or whose `.html` is newer than its `.mp4`:
   ```bash
   node "$SKILL_DIR/scripts/render.mjs" shorts/<name>.html shorts/videos/<name>.mp4 --poster 3
   ```
   It takes about 12 s of work per second of video (a 55 s short ≈ 11 min). Run it in the background and
   do step 2 meanwhile. `--poster <s>` also saves `<name>.jpg`, the cover; choose a second where the
   title and the main drawing are both on screen. `--from/--to` render a stretch, useful for a quick check.
   **Narration:** when a short has a voice track in `shorts/audio/<name>.mp3` (the slice of the narration
   that this part covers), add `--audio shorts/audio/<name>.mp3`; it is muxed starting at frame 0.
   When a series has a hook and a main part cut from one narration, also join them into one file with
   the continuous full narration underneath, named so it sorts first in the gallery:
   ```bash
   python3 "$SKILL_DIR/scripts/join.py" shorts/videos/<serie>-completo.mp4 --audio shorts/audio/<serie>-narracao.mp3 shorts/videos/<serie>-gancho.mp4 shorts/videos/<main>.mp4
   ```
   and give it a poster (`ffmpeg -ss 2 -i <completo>.mp4 -frames:v 1 <completo>.jpg`).
2. **Check** a few frames before building: `ffmpeg -i shorts/videos/<name>.mp4 -vf "select='not(mod(n\,150))',scale=270:-1,tile=6x2" -frames:v 1 sheet.jpg`
   and look at the sheet: no blank frames, titles fully landed where expected, nothing cut off.
3. **Build** the site folder:
   ```bash
   python3 "$SKILL_DIR/scripts/build_site.py" shorts/videos shorts/site --sources shorts
   ```
   The title shown for each video is the text after the em dash in the animation's `<title>`.
4. **Publish** with the artifacts `publish_files` tool, every file of `shorts/site/` (`index.html`, each
   `.mp4`, each `.jpg`), `as` = the bare file name.
   - First time: no slug, `title` "Como Sobreviver a Esse Dia · Vídeos", `icon` "video". Then call
     `declare_capabilities` with `{"downloads": {}}` (a new page is published first, then declared).
     Save the returned slug in `$SKILL_DIR/site.json` as `{"slug": "..."}`.
   - Later: read the slug from `site.json`, call `list_files`, and republish with `slug` and
     `base_version` (from `get_artifact`). The capability is already declared.
   - A file must be under 32 MiB; if an MP4 is bigger, re-render with `-crf 22` (edit the ffmpeg line in
     `render.mjs`) rather than cutting the video.
5. **Hand over** the page link in one sentence and say which shorts it holds.

The MP4s and the site folder are git-ignored: they are rebuilt from the HTML whenever needed.

## Render mode contract (for new animations)

`render.mjs` opens the page at `#render` and drives it frame by frame. Each animation must, when
`location.hash` contains `render`:
- hide its start button and stop its own real-time loop;
- expose `window.__render = { duration, ready, seek(t, fps) }` where `ready` is a promise (fonts loaded)
  and `seek` puts the GSAP timeline at `t` (`tl.seek(t, false)`), sets every `CSSAnimation` to
  `currentTime = t*1000` (paused), and advances any canvas/particle loop by `60/fps` steps.

`shorts/curto-01-nao-procure-um-medico.html` implements it at the end of its script: copy that block.

## Sound effects

If the page exposes `window.__render.sfx()` (an async function returning a WAV of its sound effects in
base64, rendered with `OfflineAudioContext` from the same cue list the page plays live), `render.mjs`
mixes it under the narration (`amix` + limiter) automatically. Keep effects light: about 12 dB below the
narration on average, whooshes peaking around −18 to −24 dB, impacts no louder than −8 dB.
`shorts/curto-04-hindenburg.html` is the reference (CUES, SYN, sfxPump, renderSfxWav).

## Syncing an animation to a narration

1. Transcribe with word timings: `pip install faster-whisper`, then run the `medium` model with
   `language="pt", word_timestamps=True`, feeding it audio decoded by ffmpeg to 16 kHz float (the
   bundled PyAV decoder can be version-mismatched). The model comes from huggingface.co (allowed in this
   environment; set `HF_HUB_DISABLE_XET=1`).
2. Whisper's word starts drift by up to ~0.4 s, worst on the first word. Anchor every phrase start to
   `ffmpeg -af silencedetect=noise=-40dB:d=0.12` (a phrase starts at a `silence_end`), and use
   Whisper only for words inside a phrase.
3. Cut the narration at a silence into one slice per HTML part (`shorts/audio/`), and put each slice
   in its page as base64 in `<script id="narr" type="text/plain">`. The page plays it with WebAudio
   (unlocked by the start button's tap, which also works on iPhone) and lets the audio clock drive the
   timeline. `shorts/curto-01-gancho.html` is the reference.
4. Titles land on the spoken word: start a letter-drop title about 0.1 s before the word, a "slam"
   title on the word.

## Environment notes

- Chromium: uses Playwright's; set `CHROME=/path/to/chrome` to use another binary.
- GSAP from the CDN is blocked in some sandboxes: `render.mjs` then serves the local copy from
  `.claude/vendor/claude-animation-skills/kit/vendor/gsap.min.js` (or `GSAP_JS=/path`).
- The page's download goes through the artifact `downloads` capability (the viewer confirms each
  save). Opened outside claude.ai, the button falls back to a normal browser download.
