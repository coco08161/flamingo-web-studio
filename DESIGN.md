# DESIGN.md: Flamingo Web Studio, Concept 1 "The Kinetic Monogram"

One home page for Flamingo Web Studio, a one-person Miami studio that builds custom sites for small local businesses.
The logo's swoosh F (a flamingo neck and beak that together make an F) is a real 3D object: a white clay sculpture floating in a magenta photo studio.
From straight on it is the flat logo. Move or scroll, and it turns out to be solid, then it comes apart and becomes a website.

Files: `index.html`, `assets/css/main.css`, `assets/js/main.js` (page + GSAP story), `assets/js/scene.js` (three.js stage),
`assets/models/flamingo.glb` (Blender), `assets/img/` (still render, client screenshots, logo SVGs), `blender/` (build script, .blend, preview).
The logo itself is drawn in code by `logo/src/build-logo-v2.mjs` (circle arcs and lines, lettering as outlines, no font files).

## 1. Visual Theme & Atmosphere
- A gallery, not a nightclub. White walls, one vivid magenta studio, matte white clay, crisp daylight shadows.
- The hero copy is a museum wall label (white placard) next to the sculpture. Story captions use the same placard.
- Calm and precise. Motion is slow and eased; nothing bounces, blinks or loops for attention.
- Not neon, not dark mode with glow. The earlier neon skyline site (`site/`) was rejected; nothing is reused from it.

## 2. Color Palette & Roles
| Token | Hex | Role |
|---|---|---|
| `--magenta` | `#D1126A` | Studio backdrop color, header bar after the hero, prices band, small links. White text on it passes AA (5.2:1). |
| 3D cove base | `#B80A5C` | Lit in WebGL it reads as the same vivid magenta. |
| `--pink` | `#FC2F64` | Brand pink. Large type, marks and card accents only (3.7:1 on white, too low for small text). |
| Facet pink | `#FF5A86` | The light band on the logo swoosh; also on the swatch card. Not used for text. |
| `--wing` | `#FBC1D5` | Glowing card gradients. |
| `--blush` | `#FAD3E0` | Picks in the quote sentence (on magenta), card gradients. |
| `--ink` | `#161616` | Text, primary buttons, footer. |
| `--paper` | `#FFFFFF` | Page and placards. |
| `--mist` | `#FCF4F7` | Services band. A cool pink-white, not cream. |
| `--muted` | `#55555A` | Secondary text on white (7:1). |
| Clay | `#F7F4F1` | Sculpture base color, warm white. |

## 3. Typography Rules
- Display: **Archivo** (Google Fonts, variable width), weight 700 to 800, `font-stretch` 112 to 118%. Wide and solid, like the logo's letters.
- Body: **Figtree** 400 / 500 / 600, 16 to 18px, line height 1.5 to 1.6.
- Headings use `text-wrap: balance`, paragraphs `text-wrap: pretty`. Tracking no tighter than -0.015em.
- One h1 (in the hero placard). Hero headline stays modest (25 to 32px); the sculpture is the headline.
- No kicker labels above headings, no italic serif display, no all caps body, no numbered 01/02 labels.

## 4. Component Stylings
- **Placard**: white, 4px radius, soft magenta-tinted shadow, no border. Title, short text, two buttons, a small museum-style credit line.
- **Buttons**: pills, 44 to 46px tall. Ink (primary), ink outline (secondary), white on magenta (header and prices).
- **Browser frame**: rounded 10px window, light bar with three dots and the site's address, real screenshot inside. Lifts 6px on hover (expo out).
- **Ledger** (services): rows with a bold name on the left and one plain sentence on the right, ruled lines between.
- **Quote sentence**: from `mockups/c-quote.html`. Selects sit inside a sentence and resize to the chosen word; blush underline on magenta. Clearly tagged "Sample prices".
- **Contact form**: boxed fields, magenta focus ring, honeypot field, FormSubmit TODO (not wired).
- **3D pieces**: wireframe components (white line drawings of nav, hero, text, button, image, column), glowing cards (shader: rounded rect, soft gradient and value noise in blush, wing and pink, with a light halo; a swatch card with the logo colors, type, gradient, button, grid and photo cards), browser windows with the client screenshots, and drafting-grid planes.

## 5. Layout Principles
- 12 column grid, max width 1240px, side padding `clamp(20px, 4vw, 56px)`.
- Work is deliberately uneven: a large lead piece, a smaller piece set lower on the right, then a wide row with the image on the right. No identical card grid.
- Section heads: big title left, one plain sentence right, aligned to the baseline.
- Text measure stays under about 46ch.

## 6. Depth & Elevation
- Real depth lives in the WebGL stage: one strong directional light (PCF soft shadow map, 2048px desktop, 1024px phones), a hemisphere fill tinted magenta, a dim RoomEnvironment for soft clay highlights, and a blurred contact shadow under the floating sculpture.
- The cove is a swept profile (floor, quarter-circle, back wall) so shadows fall cleanly onto it.
- In HTML, only placards and browser frames get a shadow. No glassmorphism, no hairline-plus-big-shadow combos.

## 7. Do's and Don'ts
- Do keep the dead-on start exact: the camera begins nearly orthographic (4 degree FOV) and dolly-zooms to 30 degrees, so the flat logo turns into a sculpture.
- Do use `power3` or `expo` easing. Never bounce or elastic.
- Do keep copy plain and true. The three clients and what was built for them come from `Web Design/Clients.md`.
- Don't mention Wix. Don't invent reviews, stats or quotes. Prices are samples until the real rates exist.
- Don't add an auto-scrolling marquee, pulsing dots or a looping scroll cue.
- Don't use em dashes in copy.

## 8. Responsive Behavior
- Wide screens: sculpture sits in the free space right of the placard and shrinks when that space is tight (`layout()` in scene.js works it out in pixels); the Launch frames pull in and the camera backs off so all three windows fit. A word list (Sketch, Structure, Design, Launch) on the right shows the current step.
- Narrow screens (aspect under 0.9): the camera frames the sculpture in the top half and the placard sits at the bottom; browser windows stack vertically in the Launch step; the nav collapses into a Menu button.
- DPR capped at 1.75. Rendering stops when the stage is off screen or the tab is hidden.
- `prefers-reduced-motion` or no WebGL: no canvas and no pinning. The hero shows the Blender render: `assets/img/flamingo-still.jpg` (wide, sculpture right of centre) or `flamingo-still-tall.jpg` on portrait screens (sculpture in the upper half) and the four steps become a plain list. `?still` forces this mode for testing.

## 9. Agent Prompt Guide
- The 3D model comes from `blender/build_flamingo.py` (Blender 5.3, headless):
  `blender.exe -b --factory-startup --python-exit-code 1 --python blender/build_flamingo.py`.
  It reads the `swoosh`, `f-body` and `beak` paths from `logo/flamingo-icon-white.svg`, extrudes each to 22% of the mark height, bevels 0.012,
  and splits them with EXACT booleans into 6 parts: `neck` and `head` (the swoosh), `beak`, `mid_bar`, `bend` and `stem` (the F body), about 8k triangles.
  Parts meet exactly at the cuts (an overlap gave dark seam lines in Cycles). It hardens normals, exports
  `assets/models/flamingo.glb` (2 units tall, centered, facing +Z) and renders `blender/flamingo-preview.png` plus `flamingo-preview-tall.png`
  with the beak lifted a little out (`LIFT_OFF` / `LIFT_ROT`, the same pose as `LIFT` in scene.js). Make the web stills with `site/src/to-jpg.ps1` (1920 and 1080 wide, quality 82).
  Set `FWS_NO_RENDER=1` to skip the Cycles render, or `FWS_STILLS=wide` / `tall` to render just one still. The tall still uses a 70mm lens (wide: 85mm) so phones don't crop the beak.
- The story is a single GSAP timeline in `main.js` that tweens the plain object `S` from `scene.js`
  (`intro`, `lift`, `hero`, `yaw`, `pitch`, `frame`, `explode`, `morph`, `card`, `drift`, `launch`, `frames`, `grids`). Change timing there, not in the render loop.
- Part offsets, rotations, UI piece types and board positions are in the `PARTS` table at the top of `scene.js`.
- Screenshots: `?shot` drives GSAP and the render from a timer because headless Edge freezes requestAnimationFrame. `?p=0.5` jumps into the story. In headless Edge take mid-story shots through `site/src/frame.html` (it scrolls an iframe); a direct `?p` capture comes out offset or blank, and the frame scroll is sometimes missed (retake).
  In SwiftShader shots a faint hairline can show where two parts meet. It is a software-renderer MSAA quirk (it goes away with antialias off) and real GPUs don't draw it.
- When the real prices, contact inbox and domain exist: replace the sample `data-price` values, wire the form to FormSubmit, and update the browser-frame addresses in `main.js`.

## Wording rule
Don't claim the sites are "hand-coded", "hand-written" or "built by hand" (the user asked to remove these, 2026-12-13). Say "custom".

## About page (`about/index.html`, added 2026-12-13)
- Magenta intro band with a big "Hi, I'm Ramon." and two tilted "Tools I use" cards: GitHub (ink) and Blender (orange #E87D0D). The marks are inline SVG paths from Simple Icons 13.21 (CC0), unmodified, with an owners-credit wall label. This replaced the clay still, then a site stack, at the user's request.
- Story section (facts list + two paragraphs), a "How I work" ledger on mist, a magenta call-to-action band, and the same footer.
- No inline scripts: `assets/js/about.js` only runs the phone menu. The CSP is `script-src 'self'`.
- First name only by default (the owner is a student). Linked from the main nav, the footer and sitemap.xml.
- **Cache busting:** GitHub Pages caches files for 10 minutes. When main.css or about.js changes, bump the `?v=` number on their links in index.html and about/index.html.

## Performance (2026-12-13)
- **No GPU, lighter 3D:** the head script asks for WebGL with `failIfMajorPerformanceCaveat` and checks the renderer name (SwiftShader, Microsoft Basic Render Driver, llvmpipe). Software rendering sets `data-gpu="soft"`: pixel ratio 0.75 (floor 0.5), no MSAA, low tier. When the picture stops changing (250 ms), one frame is drawn at pixel ratio 1.5+ and the browser scales it down, so resting edges are smooth. The governor ignores gaps over 600 ms (hidden or throttled tab). Save-Data or reduced motion get the still page.
- **Quality tier:** phones and machines with ≤4 cores or ≤4 GB start "low": pixel ratio 1.25, standard clay material, 1024 PCF shadows, no MSAA on phones with DPR ≥ 2. Others: pixel ratio 1.5, physical clay, 2048 soft shadows.
- **Draw on demand:** the loop skips frames when nothing changed (state key, cursor settled, no drift). The shadow map is redrawn only when the sculpture moves.
- **Governor:** it times real frames. If a frame takes more than 26 ms, the pixel ratio drops ×0.78, down to 0.6. Under 18 ms for 4 windows, it creeps back up. Still more than 45 ms at the floor: `onSlow` → `fallback()` undoes the GSAP context, frees the GL context and switches to the still page.
- **Check switches:** `?perf` logs the governor, `?slow` forces the fallback, `?still` gives the still page.
- **Measured on the user's PC:** RTX 4060 Ti about 275 fps, unchanged. Chrome in software mode: scrolling went from 5 fps to 58 fps (pixel ratio settles near 0.66).
- Work images carry `?v=2`: a broken copy of the Beauty Studio shot got stuck in a browser cache during a failed deploy.
- The header turns solid when `.stage-view` leaves the top, so it stays readable on the still page.
