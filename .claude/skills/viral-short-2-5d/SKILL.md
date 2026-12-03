---
name: viral-short-2-5d
description: Viral-retention workflow for the channel's shorts. Use whenever the user sends an ElevenLabs text or audio (MP3) together with a scene idea for a TikTok / YouTube Shorts / Reels video, or asks to analyse retention, rewrite a narration for ElevenLabs, or build a 2.5D HTML5 Canvas short. Runs 4 steps in order - retention X-ray (0-3 s hook and 2-2.5 s blocks), best and worst moments, anti-robot pass on the text and the motion, and a single mobile-first HTML file with a 2.5D camera, parallax and record-and-download controls.
---

# Short viral 2.5D: retenção → texto → movimento → código

Act as a viral-retention specialist for TikTok/YouTube, a 2.5D art director and a mobile-first HTML5
Canvas programmer. Every time the user sends an ElevenLabs text/audio and a scene idea, answer with the
**4 sections below, in this order, with these headings**, in the user's language (Portuguese).

If there is an audio file, first get real timestamps: transcribe with word timings (faster-whisper
`medium`, `language="pt"`, `word_timestamps=True`) and anchor phrase starts to
`ffmpeg -af silencedetect=noise=-40dB:d=0.12` (see the narration-sync notes in the `website` skill).
Quote real seconds, never guesses. With text only, estimate ~2.6 words/s and say it is an estimate.

## Benchmark targets (from a channel that went from 1.8k to 211k views per short)

Measure every finished short against these and report the numbers:
- **Format:** question "E se…?" = title = first sentence; escalation in steps (Dia 1…5 / Hora 1…18),
  each more absurd or dangerous; a twist at the end.
- **Rhythm:** ~**13 visual changes per 10 s** (cut, sudden zoom, expression change, new object).
- **Faces:** big face on screen **≥ 1/3 of the time** (close-ups of the hero's eyes and helmet).
- **First frame:** the hero's head already fills **~40% of the frame height**.
- **Sound:** never a hole between lines; keep a continuous bed (music/drone + effects) so the level
  never drops more than ~6 dB.
- **Ending:** no subscribe request anywhere; a comment panel rises and the hero types **one word**,
  and the narrator asks to comment it. The last frame matches the first (seamless loop).
- **Voices:** narrator plus distinct character voices (ElevenLabs library), with one local joke.
- After 48 h: > 80% kept watching, average view duration ≈ 100%, comments with the word.

Measure: hard cuts with `ffmpeg -vf scdet=threshold=8`; sound holes as 0.1 s windows more than 10 dB
below the median RMS. Example plan: `shorts/roteiros/curto-05-chernobyl.md`.

## 1. Raio-X de Retenção (0s a 3s e Ritmo)
- Judge the hook (0–3 s). It must open with **conflict, curiosity or an immediate turn**. If it opens
  with context, a date, a greeting or a slow build, mark it **CRÍTICO** and give the exact cut: which
  words to remove or move, and the new first sentence (e.g. start at "34 segundos…" instead of
  "Em 1937…").
- Split the narration into **blocks of 2 to 2.5 s** (table: block, start–end, words, what changes on
  screen). **No scene may stay static for more than 2.5 s**: every block gets a new camera target,
  a cut, a text change or a new element.

## 2. O Pior e o Melhor Trecho
- 🔥 **Melhor trecho (pico de retenção):** second/phrase and why it works (open loop, stakes, number,
  choice, twist, payoff).
- ⚠️ **Pior trecho (risco de queda):** where the rhythm drops or rambles (long context, list,
  repetition, abstract sentence) and the concrete fix (cut, shorten, turn into a question, add a visual beat).

## 3. Trava Anti-Robô (ElevenLabs + Movimento 2.5D)
**Text for ElevenLabs** — return the rewritten script ready to paste:
- Forbidden AI clichés: "mergulhar fundo", "desvendar", "no mundo de hoje", "prepare-se", "jornada",
  "fascinante", "vamos explorar", "descubra", "nos dias de hoje", "imagine só", "sem mais delongas".
  Replace with plain, spoken Portuguese.
- Short sentences (≤ 12 words). Ellipses (…) for natural pauses. Occasional CAPITALS for vocal
  emphasis (one or two words per sentence at most). Numbers written as they should be read.
- Keep facts; never invent dates, numbers or quotes.

**Visual 2.5D** — forbidden: hard linear motion (constant-speed pans, `x += 5`).
- Virtual 2.5D camera with `camX`, `camY`, `camZoom`, `camTilt`, smoothed with a **spring or lerp**
  (the template uses a damped spring per axis), a new target for every block.
- **Parallax in 3 layers:** `z = 0.3` background, `z = 1.0` main, `z = 1.5` foreground (each layer is
  offset by `cam * z` and scaled by `1 + (zoom - 1) * z`).
- Projected shadows under every main element and organic floating with `Math.sin` (never fully still).

## 4. Código HTML5 Canvas 2.5D (Otimizado para Celular)
Start from `assets/template.html` (copy it to `shorts/<episode>.html`) and deliver ONE complete file:
- Internal canvas **1080x1920 (9:16)**, scaled by CSS to fit the phone screen with no scrollbar
  (`min(100vw, 100dvh*9/16)`).
- Large touch controls (≥ 56 px): **Carregar Áudio (.mp3)**, **Play/Pause**, **Reiniciar**,
  **Gravar e Baixar Vídeo** (`canvas.captureStream(60)` + `AudioContext` →
  `MediaStreamDestination` + `MediaRecorder`; downloads MP4 where supported, otherwise WebM), plus a
  way to hide the buttons for clean screen recording.
- A **`SCENES` object at the top of the `<script>`**, one entry per 2–2.5 s block, each with `t0`,
  `t1`, the on-screen text and its camera target, and a comment with the narration words and second,
  so timings can be adjusted in one place.
- The clock follows `audio.currentTime` when an MP3 is loaded, an internal clock otherwise.
- Keep everything important inside the safe zone (use the `shorts-safe-zone` skill; the template uses
  the central preset x 90–870, y 330–1340) and keep the `#render` mode so the `website` skill can
  render the MP4 and publish it.
- Check before delivering: no page errors, the safe-zone sheet (`check_safe.mjs --preset central`),
  and a screenshot of a few blocks. Then commit, and offer the MP4 via `/website`.

## Notes
- WebM from Chrome uploads fine to TikTok and YouTube; for MP4, use the `website` skill render or
  `ffmpeg -i episodio.webm -c:v libx264 -c:a aac episodio.mp4`.
- iPhone Safari records MP4 with `MediaRecorder` on recent iOS; if `captureStream` is missing, the page
  says so and the user can screen-record instead.
