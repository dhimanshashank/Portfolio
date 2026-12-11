# Portrait character prompts (Gemini)

A set of new drawings of you, in the same pencil style as the hero portrait, showing
different expressions and poses. Each one has a planned place on the site. Generate the ones
you like, send them over, and I'll wire them in.

## How to generate

1. **Attach the reference image** to every prompt:
   `public/hero/portrait-sketch.webp`. If Gemini drifts away from your likeness, attach a
   real photo of you as a second reference.
2. **Paste the shared style block below,** then the prompt for the pose you want.
3. **Generate 3–4 variations** per pose and keep the one that looks most like you. Likeness
   matters more than pose accuracy.
4. **Same session:** keep one Gemini chat for the whole set, so the face, hair and shirt stay
   the same from drawing to drawing.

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

**Why plain paper and not transparent:** the site blends each drawing onto its own paper
colour, as it already does with the work-card art, so an off-white background disappears
cleanly. Transparent backgrounds from image models usually come out with a grey halo.

## The set

**Sizes:**
- **Full or half figures:** 1200 × 1500 (4:5), with the figure centred and about 10% empty
  paper on each side.
- **Head-only:** 1024 × 1024.

**Saving:** WebP, around 80% quality, under 140 KB each, named as in the table, in
`public/art/me/`.

| # | File | Expression and pose (after the shared style) | Where it goes |
|---|---|---|---|
| 1 | `me-wave.webp` | Half body, facing the viewer, big open smile, right hand raised in a friendly wave at shoulder height. The orange accent is a small enamel pin on the shirt pocket. | Contact page header; phone homepage greeting |
| 2 | `me-point.webp` | Half body, turned slightly left, smiling, right arm extended pointing to the viewer's right as if presenting something beside them. The orange accent is the cuff of the pointing sleeve. | Beside "Selected work" on laptop, pointing at the cards |
| 3 | `me-think.webp` | Half body, looking up and to the side, thoughtful half-smile, one hand on the chin, other arm folded across the chest. The orange accent is a pencil tucked behind the ear. | "What broke" section; Writing page header |
| 4 | `me-oops.webp` | Half body, eyebrows raised, sheepish "oops" grin with teeth showing, one hand on the back of the head. The orange accent is a small sticky note on the shirt. | 404 page; the step where the system broke at five students |
| 5 | `me-laptop.webp` | Full figure sitting cross-legged on the floor with an open laptop on the knees, focused expression, slight smile, typing. The orange accent is a small light on the laptop lid. | Work page header; case study endings ("what's next") |
| 6 | `me-coffee.webp` | Half body, relaxed, leaning slightly to one side, holding a coffee mug in both hands near the chest, warm smile, eyes on the viewer. The orange accent is the mug. | "Let's talk" closing card; contact form success |
| 7 | `me-thumbs.webp` | Half body, facing the viewer, confident grin, one thumbs up held forward. The orange accent is a small wristwatch strap. | "Copied" and "Sent" confirmations; form success |
| 8 | `me-award.webp` | Half body, proud but humble smile, holding a framed certificate at chest height with both hands, the certificate drawn blank. The orange accent is a ribbon seal on the certificate. | Award card on the homepage and About page |
| 9 | `me-walk.webp` | Full figure walking to the viewer's right, mid-stride, looking back over the shoulder at the viewer with a playful smile, a small backpack on one shoulder. The orange accent is the backpack tag. | "Prefer to explore?" 3D card; the 3D version invite |
| 10 | `me-servers.webp` | Full figure sitting casually on top of a neat stack of three server boxes, one leg dangling, laptop closed on the lap, easy smile. The orange accent is one status light on the middle server. | About page, "How I work" |
| 11 | `me-peek.webp` | Only the head, one shoulder and one hand visible, peeking in from the right edge of the frame, curious smile, as if looking around a corner. The figure is cut off cleanly by the right edge. The orange accent is the shirt collar button. | Small peek at the page edge near the footer and at the end of long case studies |
| 12 | `me-head-smile.webp` | Head and shoulders only, centred, facing the viewer, warm natural smile. 1024 × 1024. The orange accent is the shirt collar. | Round avatar: receipts, chat-style notes, phone header |
| 13 | `me-head-wink.webp` | Same framing as #12, playful wink with a lopsided grin. 1024 × 1024. The orange accent is the shirt collar. | Easter-egg moments: ⌘K menu, end of the 3D tour |
| 14 | `me-head-focus.webp` | Same framing as #12, serious focused expression, eyes slightly narrowed, as if reading code. 1024 × 1024. The orange accent is the shirt collar. | Case study "How it works" sections |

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

- Brighten each paper background to match the site, convert to WebP and blend them in like
  the other art.
- Add the drawings to the places listed in the table, with motion:
  - #1 waves on load.
  - #2 slides in pointing as the work cards appear.
  - #4 appears on the 404 page with a small shake.
  - #7 pops up on success.
  - #11 peeks in when you reach the end of a page.
- Use the three head drawings as small round avatars.
