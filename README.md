# Spectacle

Markdown, made alive. A colorful, dependency-free presentation app built with HTML, CSS, JavaScript, and Node's standard library.

**Launch the web app:** https://majiccode.github.io/cool-present/

The hosted app includes the sample deck and can load your local Markdown folder directly in the browser. No server or installation is required to present your own folder. Pushes to `main` automatically build and deploy GitHub Pages.

## Start

Run `npm start` and open http://localhost:3000. No installation is needed (Node 18+).

`npm run build` creates `dist/`, including a generated `slides.json` manifest for static hosting. The Node server discovers `/sides` dynamically during local development.

## Make a deck

Place files in `sides/` named `001-my-idea.md`, `002-the-next-chapter.md`, etc. They are automatically discovered, sorted numerically, and refreshed when edited. The folder is named **sides** intentionally.

You can also open the deck dropdown next to the Spectacle logo and choose **Load a folder**. Select a local folder containing numbered Markdown files; they are read directly in your browser and sorted numerically. Images within the selected folder work with relative paths (such as `assets/photo.jpg` or `../photo.jpg`) or folder-root paths (`/assets/photo.jpg`). The folder is not uploaded. Use **Reload folder** in the overview to pick it again after edits, or **Open /sides deck** in the menu to return to the server deck.

Optional frontmatter:

```md
---
title: My idea
theme: lilac
layout: cover
eyebrow: THE BIG IDEA
effect: pencil
---
# A big *beautiful idea.*

Your story starts here.
```

Themes: `cream`, `lilac`, `mint`, `peach`, `night`. Layouts: default, `cover`, `image`. Drawing effects: `pencil`, `brush`. Markdown supports headings, paragraphs, bold, italic, links, images, blockquotes, lists, fenced code, horizontal rules, and tables. Raw HTML is escaped.

## Colors & palettes

Open **Colors & palette** from the deck menu or beside the render-style selector. Choose a deck-wide base scheme (cream, lilac, mint, peach, night, ocean, rose, or graphite), and optionally set custom background and accent colors. Changes apply immediately to slides, overview thumbnails, lettering, doodles, and transition glows. Settings are remembered in this browser; **Reset to slide colors** restores individual slide themes.

Slides can set `theme: ocean` (or another theme), `background: "#f2eadb"`, and `accent: "#b54e71"` in frontmatter. Colors use six-digit hex values. Custom UI colors take precedence over frontmatter; frontmatter colors take precedence over the base scheme. Text automatically switches to light or dark when the background is customized.

Rendering styles: add `style: pencil`, `style: watercolour`, `style: oil`, or `style: pastel` to frontmatter. Each medium changes lettering treatment, surface texture, and the animated drawing tool. The **Render style** dropdown overrides the current deck's medium; select **As written in slide** to restore each slide's own style. These are procedural artistic treatments using native CSS and SVG, not image-generation filters.

Add `style: calligraphy` for flowing lettering written with a gold split-nib ink pen. It uses available system calligraphy fonts, with an italic serif fallback, and the same actual-glyph stroke renderer. **Occasional calligraphy** gives slides 2, 5, 8, etc. a calligraphy treatment while keeping the other slides' own styles. The final sample slide uses calligraphy by default.

Use a fenced `chart` block containing JSON: `{"type":"bar","labels":["Jan","Feb"],"values":[20,80],"label":"Growth","unit":"%"}`. Types: `bar`, `line`, `donut`. Values must be nonnegative; donut segments must have a positive total.

Use a fenced `graph` block: `{"nodes":[{"id":"a","label":"Idea"},{"id":"b","label":"Reality"}],"edges":[["a","b"]]}`.

Images may be local (`/assets/image.svg`) or HTTPS URLs. Keep slides concise so they fit on a screen; longer slides can scroll.

## Controls

- Left / Right arrows, Space: navigate
- Home / End: first / last slide
- O: slide overview
- F: fullscreen
- P: autoplay (12 seconds per slide)
- R: replay the drawing
- ?: keyboard shortcuts
- Escape: close dialogs / overview

The toolbar also includes motion and sound toggles. Sound is synthesized locally and off by default. Reduced-motion preferences are respected.

## Music → chiptune

The audio dock has two separate choices: **Talk & transcribe** for live words and drawing commands, and **Sing → chiptune** for melody following. Both remain visible in fullscreen Present mode. Clicking Talk stops the synth and starts speech recognition; clicking Sing pauses speech and starts music analysis. The top-right Talk button also starts speech directly.

Click **Music → chiptune**, allow the mic, and sing, hum, whistle, or play a single-note melody. A local autocorrelation pitch detector finds steady notes and quantizes them to a square-wave 8-bit synth, displaying note names. Set synth volume with the slider; headphones reduce feedback. Silence or unpitched sound mutes the synth. Speech mode and music mode are mutually exclusive, and hiding the tab stops the mic and synth.

This is a live monophonic melody follower, not full-song transcription. Singing and speech cannot reliably be distinguished automatically; choose the mode yourself. Chords, drums, noisy recordings, and pitch changes can confuse the detector. Music analysis happens locally without a speech service.

## Presenter mic & live captions

Click **Start presenter mic**, grant microphone access, and speak. A Web Audio waveform responds to your voice; the browser's Web Speech recognition produces live captions. Finalized spoken words that match words on the current slide are underlined by a visible pencil or brush. Matching ignores capitalization and punctuation and keeps accents; it matches words, not partial substrings. Each occurrence is underlined once per slide. Changing slides clears the underlines; the mic continues listening.

Choose a speech language before starting. Stop the mic using either mic button. Switching away from the tab also stops recording. Audio is never played back through your speakers. Speech recognition availability varies by browser and may use the browser vendor's online service; Web Audio itself analyzes the microphone locally. Chrome or Edge over HTTPS or localhost is recommended. No transcription is stored by this app. Reduced-motion mode uses immediate underlines.

### Spoken drawing commands

With the presenter mic on, say **“draw a butterfly”**, **“sketch a flower”**, **“draw me a house”**, or **“paint a boat”**. Supported subjects are butterflies, flowers, houses, birds, teacups, sun/clouds, mushrooms, and sailing boats. The pencil draws a centered illustration stroke by stroke, fills enclosed regions, and brings it gently to life. Requests start immediately if the pencil is free, or queue behind the current sketch (up to three waiting). Drawing commands work on any slide and are not added as voice-canvas prose. Motion must be enabled.

Also try **“draw a horse”**, **“draw a cow”**, **“draw a chicken”**, **“draw a rainbow”**, **“draw a car”**, **“draw a truck”**, or **“draw a person”**. Aliases include pony, hen, rooster, lorry, and child. Rainbows fill with a sequence of warm-to-cool colors. These are built-in hand-drawn illustrations, not open-ended AI image generation.

### Listen & create slides

A blank Markdown slide, or one with `layout: live`, becomes a voice canvas. Start the presenter mic and finalized spoken phrases appear as large, pencil-written lettering. New phrases smoothly scroll earlier words up the screen; older phrases fade and the latest ten are retained. Butterflies, garden effects, and background doodles continue. The example deck includes `008-listen-and-create.md` in `/sides`.

Live phrases use a fast writing pass (roughly 0.35–1.8 seconds, depending on length) to keep pace with speech. Background doodles retain their slow sketching pace.

## A living canvas

The pencil and brush write the actual browser-rendered letters stroke by stroke. Each glyph is rasterized and thinned to its medial-axis writing paths. The visible nib follows those paths while depositing ink through a glyph-shaped SVG mask, preserving the font's edges and counters. Letter interiors appear underneath the moving tool, without a final fill pop. Fonts are supplied by your system; there are no external font or library requests.

**Country garden** is the default atmosphere: swaying flowers, tiny wandering flies, birds overhead, and butterflies that fly to individual heading letters, land, rest with folded wings, and take off again. Choose **Spark**, **Fire**, **Smoke**, **Confetti**, **Butterflies**, or **Go wild** beneath the slide. Sparks also follow the drawing nib. Go wild mixes all four particle effects and butterflies. The scene becomes more animated when a slide is left idle. Motion can be disabled at any time.

Slide changes crossfade through a drifting halftone-dot veil and soft, glowing bokeh in the outgoing and incoming theme colors. Backward navigation reverses the drift. These transitions also respect the motion toggle and reduced-motion preference.

After a slide has been visible for **10 seconds**, a background pencil starts drawing large, ornate pictures: flowers, birds, butterflies, houses, teacups, clouds, mushrooms, and sailing boats. Each has fine interior details, botanical flourishes, curling ornaments, and layered graphite strokes. Sketches scale with the slide, reaching roughly 290–420 pixels on desktop. The pencil follows every stroke. Up to four faint drawings collect behind the content, with older sketches fading into the paper. Changing slides or turning off motion clears the drawings and cancels the timer; returning from a hidden tab starts a fresh 10-second wait.

Once a doodle is finished, soft colors flood outward inside its enclosed shapes, clipped to the drawn boundaries. The slide surface has procedural paper grain, fine fibers, and shaded edges, without any external textures.

Doodles roam across the whole paper—left, center, right, and offset positions—instead of being confined to the edges. Illustrations target 540–780 pixels, constrained to the viewport, and can extend beyond the paper edge for a full-bleed composition. They remain faint beneath the text.

Every slide also gets occasional branching lightning and flying sparks, with a soft illumination across the paper. The first strike arrives after 2.5–7 seconds; subsequent strikes are randomly spaced 6.5–15 seconds apart. Each strike fades smoothly rather than strobing. Motion-off disables them.

When a paintbrush writes, occasional wet pigment runs start at the actual drawing tip in the letter's color. The paint trickles downward, gathers into a droplet, falls, and makes a small splash. Trails fade into the paper and clear when the slide changes. Pencil, pastel, and ink-pen lettering stay dry.

Background doodles use a calm, visible pencil: strokes take at least 1.2 seconds and longer curves take several seconds, with a 450 ms pencil pause between strokes. Ornamentation is restrained, color fills spread slowly after the sketch is complete, and the pencil rests for nine seconds before starting another drawing.

Finished doodles come to life after a 5.5-second pause, once the color has settled: butterfly wings gently fold and open, a bird's wing flutters, flowers sway, boats rock, and teacup steam drifts. Other subjects have a subtle breathing motion. Ink outlines, pencil echoes, and colored regions move together; the decorative border stays on the paper. Motion starts softly and stops when the slide changes or motion is disabled.

If port 3000 is occupied, run `PORT=3001 npm start` and open http://localhost:3001.
