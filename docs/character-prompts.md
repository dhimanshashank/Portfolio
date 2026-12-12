# Portrait character prompts (Gemini)

New drawings of you in the same pencil style as the hero portrait, in different
expressions and poses. Each one has a planned place on the site. Generate the ones you
like, send them over, and I'll clean them up and wire them in.

## Where things stand (12 Dec 2026, updated)

| Status | Drawings |
|---|---|
| **On the site** | wave, point, think (all redrawn 12 Dec), oops, walk, servers, thumbs |
| **Generated, not saved yet** | coffee. It came through only as an image in chat. Save it as `public/art/me/me-coffee.png` and I'll add it. |
| **Still to generate** | laptop, award, peek, and the three heads (smile, wink, focus) |
| **Hero set** | H1, H4 and H5 are on the site (portrait, phone avatar, share image). H2's wide smile is used for the hover, without the wink. H3, the blink, is optional. |

## How to generate

1. **Attach the reference image** to every prompt:
   `public/hero/portrait-sketch.webp`. If Gemini drifts away from your likeness, attach a
   real photo of you as a second reference.
2. **Paste the shared style block below,** then the prompt for the drawing you want.
3. **Generate 3–4 variations** per drawing and keep the one that looks most like you.
   Likeness matters more than pose accuracy.
4. **Same session:** keep one Gemini chat for the whole set, so the face, hair and shirt
   stay the same from drawing to drawing.
5. **Saving:** send me the PNG Gemini gives you, at full size. I crop it, remove the paper
   and convert it myself; you don't need to resize or convert anything.

## Shared style (paste first, every time)

> Redraw the person in the attached reference portrait as a new drawing. Keep their exact
> likeness: the same face, thick wavy black hair swept up and back, full neatly trimmed
> beard, warm eyes and friendly smile, and the same checked button-up shirt worn open over
> a plain light tee. Style: hand-drawn graphite pencil on warm off-white paper (#F5F1E8),
> matching the reference exactly. Loose, confident linework, soft cross-hatching for
> shading, a light paper grain. The figure is drawn fully; the edges of the drawing fade
> softly into the paper with no frame or border. The only colour is one small accent of
> burnt orange (#CE4A0D) on the single object named in the prompt. Plain empty paper
> background with nothing else in it. No text, letters, numbers, logos, watermark,
> signature, gradients, glow or 3D-render look.

**Why plain paper and not transparent:** image models usually leave a grey halo around
"transparent" cut-outs. I turn the plain paper into true transparency myself (the same
treatment the current drawings got), so they sit cleanly on any background, including
the dark cards.

## Hero set (new)

The homepage portrait is the first thing people see. The current file is 1080 × 1440;
these give a sharper version plus two "alive" states for hover. **H1–H3 must share
exactly the same framing,** so generate H1 first, then attach the H1 result (not the old
portrait) as the reference for H2 and H3.

| # | File | Prompt (after the shared style) | Size | Where it goes |
|---|---|---|---|---|
| H1 | `hero-portrait.webp` | Half body from mid-thigh up, standing, body turned slightly to the viewer's left, face toward the viewer, relaxed confident smile, arms loosely crossed, sleeves rolled to the forearm. Centred, with about 12% empty paper above the head and on each side. The orange accent is a pencil clipped in the shirt pocket. | 1536 × 2048 (3:4) | Homepage hero card on laptop (replaces the current portrait) |
| H2 | `hero-portrait-wink.webp` | **Attach H1 as the reference.** Redraw the attached drawing exactly: same pose, framing, lines, shading and paper. Change only the face: a playful wink with the left eye and a slightly bigger, lopsided grin. Nothing else moves. | 1536 × 2048 | Hero card: swaps in when you hover or tilt the portrait |
| H3 | `hero-portrait-blink.webp` | **Attach H1 as the reference.** Redraw the attached drawing exactly. Change only the eyes: both eyes gently closed mid-blink, the same smile. Nothing else moves. | 1536 × 2048 | Hero card: a quick blink every few seconds, so the portrait feels alive |
| H4 | `hero-head.webp` | Head and shoulders only, centred, facing the viewer, warm natural smile, the top of the hair about 8% below the top edge. The orange accent is the shirt collar button. | 1024 × 1024 | Phone hero: the round photo next to "Hi, I'm Shashank" (today it's a crop of the full portrait, which loses the face at that size) |
| H5 | `share-portrait.webp` | The same person, half body, standing on the right third of a wide sheet of paper, turned slightly toward the left, smiling at the viewer, one hand in a pocket. The left two-thirds of the sheet is completely empty paper. The orange accent is a pencil clipped in the shirt pocket. | 1600 × 840 | The preview image when your link is shared on LinkedIn or WhatsApp. I add your name and role in the empty space. |

**Priority:** H1 and H4 matter most. H2 and H3 are polish; H5 makes shared links look
finished.

**If H2 or H3 come out with the body shifted:** add "Overlay-exact: every line outside
the eyes and mouth must be identical to the reference." If it still moves, send me the
closest one; I can blend just the face area onto H1.

## Character set

**Sizes:**
- **Full or half figures:** 1200 × 1500 (4:5), with the figure centred and about 10% empty
  paper on each side.
- **Head-only:** 1024 × 1024.

| # | File | Status | Expression and pose (after the shared style) | Where it goes |
|---|---|---|---|---|
| 1 | `me-wave.webp` | On the site | Half body, facing the viewer, big open smile, right hand raised in a friendly wave at shoulder height. The orange accent is a small enamel pin on the shirt pocket. | Contact page header (waves on load); footer, peeking over the big name |
| 2 | `me-point.webp` | On the site | Half body, turned slightly left, smiling, right arm extended pointing to the viewer's right as if presenting something beside them. The orange accent is the cuff of the pointing sleeve. | Beside "Selected work" on laptop, pointing at the cards |
| 3 | `me-think.webp` | On the site | Half body, looking up and to the side, thoughtful half-smile, one hand on the chin, other arm folded across the chest. The orange accent is a pencil tucked behind the ear. | "What broke" section; Writing page header |
| 4 | `me-oops.webp` | To generate | Half body, eyebrows raised, sheepish "oops" grin with teeth showing, one hand on the back of the head. The orange accent is a small sticky note on the shirt. | 404 page; the step where the system broke at five students |
| 5 | `me-laptop.webp` | To generate | Full figure sitting cross-legged on the floor with an open laptop on the knees, focused expression, slight smile, typing. The orange accent is a small light on the laptop lid. | Work page header; case study endings ("what's next") |
| 6 | `me-coffee.webp` | Generated, not saved | Half body, relaxed, leaning slightly to one side, holding a coffee mug in both hands near the chest, warm smile, eyes on the viewer. The orange accent is the mug. | Peeking over the top of the dark "Let's talk" card |
| 7 | `me-thumbs.webp` | On the site | Half body, facing the viewer, confident grin, one thumbs up held forward. The orange accent is a small wristwatch strap. | Contact form "Sent" screen (pops in) |
| 8 | `me-award.webp` | To generate | Half body, proud but humble smile, holding a framed certificate at chest height with both hands, the certificate drawn blank. The orange accent is a ribbon seal on the certificate. | Award card on the homepage and About page |
| 9 | `me-walk.webp` | To generate | Full figure walking to the viewer's right, mid-stride, looking back over the shoulder at the viewer with a playful smile, a small backpack on one shoulder. The orange accent is the backpack tag. | "Prefer to explore?" 3D card; the 3D version invite |
| 10 | `me-servers.webp` | On the site | Full figure sitting casually on top of a neat stack of three server boxes, one leg dangling, laptop closed on the lap, easy smile. The orange accent is one status light on the middle server. | About page, beside the intro |
| 11 | `me-peek.webp` | To generate | Only the head, one shoulder and one hand visible, peeking in from the right edge of the frame, curious smile, as if looking around a corner. The figure is cut off cleanly by the right edge. The orange accent is the shirt collar button. | Peeking in at the end of long case studies |
| 12 | `me-head-smile.webp` | To generate | Head and shoulders only, centred, facing the viewer, warm natural smile. 1024 × 1024. The orange accent is the shirt collar. | Round avatar: receipts, chat-style notes. (H4 can double as this one.) |
| 13 | `me-head-wink.webp` | To generate | Same framing as #12, playful wink with a lopsided grin. 1024 × 1024. The orange accent is the shirt collar. | Easter-egg moments: ⌘K menu, end of the 3D tour |
| 14 | `me-head-focus.webp` | To generate | Same framing as #12, serious focused expression, eyes slightly narrowed, as if reading code. 1024 × 1024. The orange accent is the shirt collar. | Case study "How it works" sections |

**Suggested order for what's left:** H1 → H4 → coffee (already made, just save it) →
oops → award → walk → H2/H3 → the rest.

## Tips if a result is off

- **Face drifts:** add "Match the reference face exactly; this is the same person" and
  attach a real photo as well.
- **Colour creeps in:** add "Graphite only. Everything is grey pencil except the one burnt
  orange object."
- **Too polished, like a digital painting:** add "Visible pencil strokes, slightly rough,
  like a quick sketch done in 20 minutes."
- **Background not plain:** add "Nothing behind the person. Empty paper only."
- **Hands look wrong:** regenerate, or pick a variation where the hands are partly hidden.

## What I'll do when they arrive

- Remove the paper so each drawing is truly see-through, crop it, convert to WebP, upload
  it to the asset host (`assets.shashankdhiman.in`) and place it.
- **Hero:**
  - H1 replaces the portrait.
  - H2 crossfades in on hover.
  - H3 blinks briefly every 5–7 seconds; this is turned off for people who prefer reduced motion.
  - H4 becomes the phone avatar.
  - H5 becomes the link preview image.
- **Motion for the rest:**
  - oops appears on the 404 page with a small shake.
  - award slides in beside the award prints.
  - walk strolls into the 3D card.
  - peek slides in from the edge at the end of a case study.
  - the heads become small round avatars.
