# Studio

Vinyl Cabinet borrows the typography and materials of a jazz record jacket. Warm paper, crisp black type and a single persimmon label frame the artwork. The website, documents and default app share this identity. Classic iPod and Wood Hi-Fi keep their own materials and controls.

## Palette

Use the `--vs-` properties in [tokens.css](../app/design/tokens.css). Follow the system appearance. Use link ink for small text, and reserve bright orange for illustration, selection marks and actions with dark lettering.

| Role | Light | Dark |
| --- | --- | --- |
| page | #f8f7f2 | #181816 |
| panel | #fffefa | #22221f |
| soft | #eeede6 | #30302b |
| line | #d9d8d0 | #41413a |
| ink | #191916 | #faf8f0 |
| secondary | #595952 | #c2c0b6 |
| accent | #ff602e | #ff602e |
| accent-ink | #1a100b | #1a100b |
| link and focus | #ac330c | #ff9669 |
| selected | #ffebe0 | #472b20 |
| danger | #ac2424 | #ff9292 |

## Type and rhythm

Use locally hosted Geist, with a system mono face for catalog numbers and short labels. At a 16px root use 13px captions, 14px supporting text, 16px body and inputs, 18px introductions, 22px titles, 32–52px headings and 48–108px display. Tighten display tracking and keep paragraphs at 1.5–1.7 line height. Give long documents a reading column around 70 characters wide.

Space on a 4px grid. Use 8–12px between related controls, 16–24px inside groups, 32–48px between groups and 56–100px between site sections. Add safe-area insets outside controls. Keep artwork square with a 4px corner, controls at 10px, grouped surfaces at 16px and filters and primary site links pill-shaped.

## Interaction

- Keep one prominent action per task. Pair icons with labels or an accessible name. Give controls at least 44px per axis, a visible keyboard ring and distinct selected states using shape or weight as well as color.
- Separate settings with fine rules. Keep explanations close to the control. Mark the selected theme and scan model with a check. Use danger ink for removal.
- Preserve large covers in the browser and detail view. Keep list thumbnails aligned with title and artist. Put navigation above the home indicator and keep screen contents independently scrollable.
- Use a 180ms ease-out for button feedback and screen fades. Respect reduced motion, including when moving among covers.

## Artwork

The built-in image generator produced [After Hours](../public/after-hours.webp), a fictional sleeve used for illustration. The vinyl, label and shadows are separate CSS artwork.

> Create a single perfectly square flat graphic, 1:1 aspect ratio, full-bleed edge to edge printer artwork for a fictional vintage 1960s jazz LP. No mockup, no borders, no background, no vinyl disc, no tilt. Striking high-end Swiss modernist jazz record cover art. Saturated vivid persimmon red-orange paper field, with a very bold high-contrast grainy almost black halftone photograph of a stylish Black jazz saxophonist in his thirties in dark suit wearing black sunglasses in close profile playing saxophone, head bowed, facing diagonally down toward left. His head is on right side, instrument glints at bottom left. Extreme cropped composition merging into right and lower edges. Big bold tightly kerned black Swiss grotesk lower-case title text in top left, stacked two lines: "after" then "hours". Small bold cream sans-serif "LEON ELLIS" just underneath title. Small cream "STEREO" with twin ring symbol in top right. No other text. Subtle authentic worn paper texture and specks of an old screen-printed LP. Restrained graphic designer masterpiece, strong visual hierarchy, arresting and tactile.
