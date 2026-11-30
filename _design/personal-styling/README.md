# Personal styling redesign: design handoff

For the coding agent working in `briannarimm.github.io`. You built the page that is live at `/personal-styling/` (PR #23: `personal-styling/index.html` and `personal-styling/styling.css`). Brianna reviewed it, chose a new direction, and approved an interactive prototype. Your job is to rebuild the live page to match that prototype inside the site's Jekyll layout.

This folder is reference material. Jekyll skips directories that start with an underscore, so nothing here is published. Do not move it under a published path.

## Read in this order

1. `README.md` (this file): scope and ground rules.
2. `SPEC.md`: what each part of the page looks like and does.
3. `DATA.md`: content, data shapes, storage keys, and which content is real versus placeholder.
4. `IMPLEMENTATION.md`: how to fit it into this repo, what to delete from the live page, acceptance checks, and open questions for Brianna.
5. `prototype/`: the approved prototype. Open `prototype/index.html` through a local web server to try it.
6. `screenshots/`: the prototype at desktop and phone widths, light and dark.

`/DESIGN.md` at the repo root still governs color, type, components, and voice. Where this folder and `DESIGN.md` disagree, `IMPLEMENTATION.md` section 3 lists each disagreement and says which one wins.

## What changed from the live page

Brianna's notes on the live page, in her words: too wordy; she likes visuals; sources are not necessary; the reading experience should be like a magazine. The page is written for her own use, so it keeps products, usage details, and usage notes, and drops the explanations of why.

| Live page | Redesign |
| --- | --- |
| Ten long-form hair sections | Five short, interactive hair sections |
| "My hair", "Why the ends frizz", "The long run", "Sources" | Removed |
| Static product cards | Editable product list |
| Week as a table | Seven-day calendar with editable events |
| Wash day as prose steps | Checklist with progress and a technique animation |
| Drying, between washes, overnight as three sections | One section, two boxes |
| Troubleshooting as a list | Dropdown with one answer shown |
| Makeup tab says "coming soon" | Inventory and routines, both editable |
| Theme toggle in the header only | Floating menu on the left with section links and settings |

## Ground rules

- The prototype is the approved design. Match its layout, behavior, and motion. Do not copy its code wholesale: it is one file of string-built HTML with its own token names, written to be judged in a browser, and it does not use the site's layout, tokens, or sprite.
- No backend. All user data stays in the browser. Brianna knows this and accepts it.
- No GitHub Actions. Brianna hits its usage limits. Run builds and checks locally or on the droplet.
- No photos on the hair page. Brianna said they are not needed.
- No emoji, no gradient text, no third font, and none of the other things `DESIGN.md` forbids.
- Makeup content is placeholder. Do not treat the brand names, product names, shades, routine steps, or timer lengths in the prototype as facts. See `DATA.md` section 4.
- Ask Brianna before deciding anything listed under "Open questions" in `IMPLEMENTATION.md`.

## Folder contents

```
_design/personal-styling/
  README.md
  SPEC.md
  DATA.md
  IMPLEMENTATION.md
  prototype/
    index.html            both tabs, one page
    styles.css
    app.js
    manifest.webmanifest  example only
    sw.js                 example only
    icon.svg              placeholder icon, do not ship
  screenshots/
    01-hair-light-desktop.jpg
    02-menu-open.jpg
    03-hair-edit-product-modal.jpg
    04-makeup-dark-desktop.jpg
    05-makeup-add-product-modal.jpg
    06-makeup-routine-edit.jpg
    07-hair-light-phone.jpg
    08-makeup-dark-phone.jpg
```

To run the prototype: `cd _design/personal-styling/prototype && python3 -m http.server 8000`, then open `http://localhost:8000/`. It was checked in headless Chrome at 1280px and 390px in both themes. It was not checked in Safari or Firefox, on a real phone, or with a screen reader.
