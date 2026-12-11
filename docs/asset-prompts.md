# Asset prompts (Gemini image generation)

These are optional. The site already works with its line drawings. Each image below has a
slot in the code that is ready for it.

## Shared style (paste at the start of every prompt)

> Hand-drawn graphite pencil illustration on warm off-white paper (#F5F1E8). There's a
> light paper grain and loose, confident linework, like a sketch in an engineer's lab
> notebook. Shading is soft cross-hatching. The only colour is one accent of burnt orange
> (#CE4A0D), used sparingly on the single most important element. Calm, uncluttered
> composition with generous empty paper around the subject. No text, no letters, no
> numbers, no logos, no UI chrome, no gradients, no glow, no 3D render look, no people's
> faces. Flat, front-on or slightly isometric view.

This matches the existing pencil portrait (`public/hero/portrait-sketch.webp`), so the art
and the portrait look like the same notebook.

## Work card illustrations

- **Size:** 1600 × 800 (2:1), with the subject centred in the middle 70%.
- **Save as:** WebP at about 80% quality, under 120 KB.
- **To use one:** put it in `public/art/` and add `art: "/art/<name>.webp"` to that
  project in `src/lib/work-data.ts`.

| File | Prompt (after the shared style) |
|---|---|
| `work-proctoring.webp` | A row of five small open laptops on the left, each with a tiny webcam lens drawn at the top of its screen. Thin flowing lines run from each laptop and merge into one small server box in the centre. A single clean line runs on from the server to a monitor on the right that shows a grid of small video tiles. One laptop's small tick mark is the orange accent. |
| `work-ai.webp` | A speech bubble on the left with three sketched text lines (lines only, no letters). An arrow curves into a small notebook that has a bookmark ribbon. A neat checklist card sits on the right with one ticked box. The tick is the orange accent. |
| `work-messaging.webp` | Two phones side by side, each showing a chat thread made of rounded message bubbles. A thin line connects them through a small hub in the middle. A small notification badge circle on one phone's app icon is the orange accent. |
| `work-tracklane.webp` | A long horizontal measuring tape or track. On it sit six evenly spaced milestone flags. The first is solid and filled in, the second is half sketched, and the rest are faint outlines. The half-sketched flag is the orange accent. |

## Case study header images (optional)

These would sit at the top of each case study, under the title.

- **Size:** 2400 × 1000, saved as WebP under 180 KB in `public/art/`.
- **Status:** I haven't wired these up yet. Tell me once you have them and I'll add the slot.

| File | Prompt (after the shared style) |
|---|---|
| `case-proctoring.webp` | A wide desk scene seen from above. An exam paper lies next to a laptop with a webcam. A pencil sits beside it, and a coffee cup leaves a ring on the paper. The webcam's small recording light is the orange accent. |
| `case-messaging.webp` | A wide corkboard covered in pinned index cards. Thin strings connect the cards in clusters, like chat rooms. One card has a small orange pin. |
| `case-ai.webp` | A wide workbench with three labelled-looking jars that have blank labels. Each jar holds folded paper notes, and a funnel feeds notes into the middle jar. The funnel rim is the orange accent. |
| `case-tracklane.webp` | A wide blueprint-style sketch of a small building under construction. Scaffolding covers the right half, and the left half is finished. A small crane hook is the orange accent. |

## About page and 404 (optional)

| File | Size | Prompt (after the shared style) |
|---|---|---|
| `about-desk.webp` | 1600 × 1000 | A tidy developer desk seen from a three-quarter angle. A laptop, a mechanical keyboard, a notebook open to a hand-drawn box-and-arrow diagram, and a small plant. The diagram's single highlighted arrow is the orange accent. |
| `not-found.webp` | 1200 × 900 | A paper receipt curling off the edge of a desk. Its torn end is drifting away and a small paper plane flies off with it. The plane is the orange accent. |

## Tips for consistent results

- Generate all four work cards in one chat session and say "same style as the previous
  image" each time.
- If an image comes back with text or letters in it, regenerate it. Don't edit the text
  out.
- Reject anything glossy, 3D-rendered or neon. The site's look depends on the pencil
  texture.
- Before you save, crop so there are at least 10% empty margins. The cards crop slightly
  on phones.
