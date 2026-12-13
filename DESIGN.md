# DESIGN.md: Flamingo Web Studio, Concept 1 "The Kinetic Monogram"

One home page for Flamingo Web Studio, a one-person Miami studio that builds custom sites for small local businesses.
The logo's flamingo F is a real 3D object: a white clay sculpture floating in a magenta photo studio.
From straight on it is the flat logo. Move or scroll, and it turns out to be solid, then it comes apart and becomes a website.

Files: `index.html`, `assets/css/main.css`, `assets/js/main.js` (page + GSAP story), `assets/js/scene.js` (three.js stage),
`assets/models/flamingo.glb` (Blender), `assets/img/` (still render, client screenshots, logo SVGs), `blender/` (build script, .blend, preview).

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
- **3D pieces**: wireframe components (white line drawings of nav, hero, text, button, card, column), glowing cards (shader: rounded rect, soft gradient and value noise in blush, wing and pink, with a light halo), browser windows with the client screenshots, and drafting-grid planes.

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
  It imports `logo/flamingo-icon-white.svg`, splices the pale beak into the body outline, extrudes 22% of the height, bevels 0.012,
  splits with EXACT booleans into `head`, `beak_tip`, `neck`, `body`, `wing_plate`, `f_arm`, `leg_stem` (about 14k triangles),
  hardens normals, exports `assets/models/flamingo.glb` (2 units tall, centered, facing +Z) and renders `blender/flamingo-preview.png` plus `flamingo-preview-tall.png`. Make the web stills with `site/src/to-jpg.ps1` (1920 and 1080 wide, quality 80).
  Set `FWS_NO_RENDER=1` to skip the Cycles render.
- The story is a single GSAP timeline in `main.js` that tweens the plain object `S` from `scene.js`
  (`intro`, `wing`, `hero`, `yaw`, `pitch`, `frame`, `explode`, `morph`, `card`, `drift`, `launch`, `frames`, `grids`). Change timing there, not in the render loop.
- Part offsets, rotations, UI piece types and board positions are in the `PARTS` table at the top of `scene.js`.
- Screenshots: `?shot` drives GSAP and the render from a timer because headless Edge freezes requestAnimationFrame. `?p=0.5` jumps into the story. In headless Edge take mid-story shots through `site/src/frame.html` (it scrolls an iframe); a direct `?p` capture comes out offset.
- When the real prices, contact inbox and domain exist: replace the sample `data-price` values, wire the form to FormSubmit, and update the browser-frame addresses in `main.js`.

## Wording rule
Don't claim the sites are "hand-coded", "hand-written" or "built by hand" (the user asked to remove these, 2026-12-13). Say "custom".
