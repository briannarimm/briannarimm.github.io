# Design language

A reusable spec for the look and feel of briannaimm.com: the main site (`www.briannaimm.com`) and the blog (`blog.briannaimm.com`). Hand this file to a person or to Claude when building another page, and the result should read as part of the same site.

**In one sentence:** a newspaper page: white paper (or near-black, in dark mode), near-black type, hairline and black rules, a headline serif, a text serif, a small sans for labels, and the trans flag's blue and pink as thin lines of color.

The look follows a newspaper data desk, in the manner of The New York Times' The Upshot. The owner chose it in December 2026. It replaced the earlier dark design.

**Source of truth**

| Site | Files |
| --- | --- |
| Main site (`briannarimm.github.io`) | `paper.css`, `paper.js`, `_includes/header.html`, `_includes/footer.html` |
| Blog (`bri-blog`) | `resources/css/app.css`, `resources/css/home.css`, `resources/css/article.css`, `resources/js/app.js` |

This document explains the intent so you can apply it to new layouts, not just copy the old ones. The two sites define the same tokens by hand. When a token changes in one, change it in the other.

**Changing this document:** change DESIGN.md only on an explicit request from Brianna. An explicit request is enough; no other approval is needed. Keep the copy in the blog repository (`bri-blog/DESIGN.md`) the same as the copy in the main site repository.

**Pages that keep the earlier dark design:** `/personal-styling/` (`layout: classic`, `style.css`, `script.js`) and the stand-alone pages that carry their own styles, for example `/election/` and `/fm27-guides/`. Do not use that design for a new page. Its description is in the history of this file.

---

## 1. Principles

1. **A newspaper, not an app.** White page (near-black in dark mode), columns, rules, and type. No cards, no gradients as fills, no shadows, no glow, no glass, no pill shapes.
2. **Rules do the work of boxes.** A 2px black rule opens a page or a section. A 1px black rule opens a column or a small block. A grey hairline separates items and columns. Nothing has a border on all four sides unless it is a control or a call-out link.
3. **Three type roles.** A headline serif for names, titles and headings. A text serif for reading. A sans only for small labels: navigation, dates, tags, buttons, tables, charts, captions.
4. **Dense, not crowded.** Use columns before you use length. White space separates groups; it is not decoration. A page with a short story does not need a tall hero.
5. **Color is rare.** Text is black or grey. Blue is for links. Pink is for the small labels over a headline. The trans flag's colors appear only as thin lines.
6. **Content first.** Details open on request (a timeline entry, a data table under a chart). The first screen shows who, what and where to go next.
7. **Motion is almost absent.** Hover states and small transitions only. Everything stops under `prefers-reduced-motion`.

---

## 2. Color

Define everything as CSS custom properties on `:root`. Never write a color directly in a rule: a color that is not a token does not change with the theme.

### Page (light, the default)

| Token | Value | Use | Contrast on white |
| --- | --- | --- | --- |
| `--bg` | `#fff` | Page background | |
| `--fg` | `#121212` | Headlines, primary text, black rules, solid buttons | 18.7:1 |
| `--text-soft` | `#363636` | Reading text, standfirsts, descriptions | 12.1:1 |
| `--muted` | `#5a5a5a` | Dates, bylines, captions, footer, secondary labels | 6.9:1 |
| `--border` | `#dfdfdf` | Hairlines between items and between columns | |
| `--rule` | `#c7c7c7` | Borders of tags, inputs and small outlined marks | |
| `--card-fill` | `#f7f7f5` | Hover fill of buttons; background of image wells and code blocks | |
| `--code-bg` | `#f3f3f1` | Inline code | |
| `--accent-blue` | `#365f86` | Links; organizations in the timeline; section numbers in posts | 6.7:1 |
| `--accent-pink` | `#94475f` | Eyebrow labels over a headline; the kind of an entry (Paper, Education) | 6.3:1 |
| `--c` | `#4a5fc9` | Focus outline only | 5.6:1 |
| `--wm-period` | `#0a0e13` | The period of the wordmark | |
| `--on-fg` | `#fff` | Text on a solid `--fg` button | 18.7:1 on `--fg` |
| `--fg-hover` | `#333` | A solid `--fg` button under the pointer | |
| `--selection` | `#fbd3dc` | Background of selected text | |
| `--placeholder` | `linear-gradient(135deg, #e3f4fc, #fdeef1)` | Behind the first letter when an entry has no image | |

On the blog, the two accents and the fonts can be changed in Site settings. The values above are the defaults. The main site has fixed values.

### Dark mode (main site)

A button in the header turns on dark mode. **Light is the default.** A first visit is always light, also when the visitor's system is set to dark. Do not add a `prefers-color-scheme` rule.

- **Switch:** `<html data-theme="dark">`. No attribute, or `data-theme="light"`, is light.
- **Memory:** `localStorage`, key `theme`, value `light` or `dark`. `_includes/head.html` applies it before the first paint; `paper.js` runs the button and keeps open tabs in step. `/personal-styling/` uses the same key, but follows the system setting until the visitor chooses.
- **Where the values go:** under `:root[data-theme="dark"]` inside `@media screen`, so that a printed page is always light.
- **A page with its own colors** (maps, the Equation Workbench) defines both sets in its own stylesheet, in the same way.
- **Scales reverse.** In a light-to-dark data scale, the strongest step is the darkest on white and the brightest on near-black. Legends must say which.

| Token | Dark value | Contrast on `--bg` |
| --- | --- | --- |
| `--bg` | `#121212` | |
| `--fg` | `#ededeb` | 16.0:1 |
| `--text-soft` | `#cdcdca` | 11.8:1 |
| `--muted` | `#a3a3a0` | 7.4:1 |
| `--border` | `#343434` | |
| `--rule` | `#5c5c5a` | |
| `--card-fill` | `#1e1e1d` | |
| `--code-bg` | `#242423` | |
| `--accent-blue` | `#8fb8de` | 9.0:1 |
| `--accent-pink` | `#e39db3` | 8.7:1 |
| `--c` | `#93a1f2` | 7.7:1 |
| `--fig-blue` | `#4aa3dd` | 6.8:1 |
| `--fig-pink` | `#e5709f` | 6.4:1 |
| `--wm-period` | `#e6e6ec` | 15.1:1 |
| `--on-fg` | `#121212` | 16.0:1 on `--fg` |
| `--fg-hover` | `#cdcdca` | |
| `--selection` | `#6b3044` | |
| `--placeholder` | `linear-gradient(135deg, #1d3541, #45272f)` | |

### Trans flag colors

| Token | Value | Use |
| --- | --- | --- |
| `--trans-blue` | `#5bcefa` | Decoration only |
| `--trans-pink` | `#f5a9b8` | Decoration only |
| `--trans-fade` | `linear-gradient(90deg, var(--trans-blue), var(--trans-pink))` | The 2px underline of the current page or filter; the reading progress bar; the mark under a year in the timeline |

These two colors are too light for text or for marks that carry data (1.8:1 and 1.9:1 on white). Use them as lines 2px to 4px thick, or as the 4px left edge of a call-out link. Text selection uses a pink tint, `--selection`.

### Figures and charts

| Token | Value | Use |
| --- | --- | --- |
| `--fig-blue` | `#2f8fcb` | Marks of a chart with one series: bars, columns, dots, timeline dots, the mark over a big number (3.6:1) |
| `--fig-pink` | `#d9588c` | The highlighted mark of such a chart (3.7:1) |
| `--series-1` to `--series-6` | `#2c68a8`, `#d2622d`, `#2a9d8f`, `#a8456a`, `#b88a12`, `#6b5ca5` | Lines and segments of a chart with more than one series, in this order |
| `--series-muted` | `#b9b9b9` | The lines that are not the focus of a line or slope chart |

All chart colors pass 3:1 on white as graphic marks. Chart text is black or grey, never a series color.

### Aside tints (blog posts)

Each aside color is a background, a border and a label that passes 4.5:1 on the background: blue `#eaf1f8` / `#2b4e6f`, pink `#f8ecef` / `#7d3a50`, gold `#fbf3df` / `#6e4f0b`, green `#e9f3ec` / `#2f5d40`, violet `#eeedf8` / `#3a4aa6`, dark `#1d2229` with label `#a5c5e2`. An aside is a tint under a 2px top rule in its label color.

### Rules

- Text is `--fg`, `--text-soft` or `--muted`. Links are `--accent-blue` and turn `--fg` on hover.
- One accent per element. Pink is for small uppercase labels only.
- Never use `--trans-blue`, `--trans-pink` or the wordmark pastels (`#a5c5e2`, `#e3b7c3`) as text.
- No gradient text. No gradient fills other than the two trans tokens and the pale placeholder behind a missing image.
- Keep contrast at or above WCAG AA: 4.5:1 for text, 3:1 for marks that carry data.

**Retired.** Do not use these on new pages. They belong to the earlier designs: the dark page `#0a0e13` with off-white text, warm paper `#f6f3ec`, glass fills and `--card`, the aurora blobs and the spotlight, `--grad` as a button fill, `--shadow-1`, `--shadow-2` and `--btn-depth`, and the gold palette (`#d8b47a`, `#ecd3a6`, `#b8894a`, `#1f8f78`, `#6fcdb3`, `#1a6f66`, `#9fb0f5`).

---

## 3. Typography

| Role | Token | Font | Use |
| --- | --- | --- | --- |
| Headline serif | `--font-title` | **Newsreader** (400, 700, italics) | The name on the home page, page and post titles, section heads, headings inside posts, entry titles, standfirsts, pull quotes |
| Text serif | `--font-text` | **Source Serif 4** (400, 700, italics) | Reading text: the About story, post bodies, item pages |
| Label sans | `--font-ui` | **Libre Franklin** (400, 500, 700) | Navigation, eyebrows, dates, bylines, tags, buttons, tables, charts, captions, descriptions in dense lists, the footer |

Fallbacks: `Georgia, "Times New Roman", serif` for the two serifs; `"Helvetica Neue", Helvetica, Arial, sans-serif` for the sans.

Load from Google Fonts:

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,700;1,6..72,400;1,6..72,700&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,700;1,8..60,400;1,8..60,700&family=Libre+Franklin:ital,wght@0,400;0,500;0,700;1,400&display=swap">
```

**Scale**

| Element | Font | Size | Weight | Notes |
| --- | --- | --- | --- | --- |
| The name on the home page; the blog's front-page heading | Title | `clamp(2.6rem, 7vw, 4.25rem)`; on the blog `clamp(2.75rem, 6vw, 4.5rem)` | 700 | Line height 1 to 1.02, tracking `-0.015em` |
| Page title (h1) | Title | `clamp(2rem, 5vw, 2.75rem)` | 700 | Line height 1.12. Post titles are italic |
| Standfirst (`.subtitle`) | Title | `1.3rem`, up to `1.4rem` under the name | 400 | `--text-soft`, line height 1.35 |
| Section head (h2) | Title | `1.6rem` | 700 | Under a 2px rule |
| Entry title (h3) | Title | `1.1rem` to `1.4rem` | 700 | Line height 1.2 to 1.25 |
| Reading text | Text | `1.125rem` on the main site; `1.25rem` in posts | 400 | Line height 1.55 |
| Body default | Text | `1.0625rem` | 400 | Line height 1.5 |
| Dense description | Sans | `0.82rem` to `0.88rem` | 400 | `--text-soft`, line height 1.4 to 1.45 |
| Eyebrow, kicker, kind label | Sans | `0.68rem` to `0.75rem` | 700 | UPPERCASE, tracking `+0.06em` |
| Meta: dates, bylines | Sans | `0.72rem` to `0.75rem` | 500 | `--muted` |
| Navigation link | Sans | `0.8125rem` | 500; 700 when current | |

**Rules**

- Headings are bold Newsreader with slight negative tracking. Italic is for post titles and for the titles of works.
- Uppercase is for labels of one to four words. Never set a sentence in uppercase. Type the label in normal case and let CSS change it.
- Numbers in tables, charts, dates and the timeline use lining, tabular figures (`font-variant-numeric: tabular-nums lining-nums`).
- A drop cap (Newsreader 700, about 3.4em, floated left) may open the first paragraph of a story. One per page.
- No section numbers on the main site. In posts, section numbers are a setting.
- Three families only. Do not add a fourth. Monospace is for code. One exception: the Equation Workbench sets the math itself in STIX Two Text and loads it on that page only.

---

## 4. Layout and spacing

- **Container:** `width: min(100% - 2.5rem, 72rem); margin-inline: auto`. The blog's front page uses 76rem.
- **Reading column:** about `38rem` to `40rem` for long text. Legal pages use a 44rem page.
- **Columns:** a grid with a gap of `2rem` to `2.5rem` and a 1px `--border` line in the middle of each gap. The home page of the main site has three columns in the ratio 5 : 4 : 3 (story, expertise, rail).
- **Vertical rhythm:** a page head has `1.5rem` above it and about `1.1rem` below. A section head has `1.75rem` above it and `0.9rem` below. Items in a list have `0.65rem` to `0.9rem` of padding and a hairline between them. Do not use `min-height` to fill the screen.
- **Radii:** `3px` on buttons, tags and inputs; `2px` on focus outlines; `50%` on round marks. Images, columns and blocks have square corners.
- **Header:** not sticky. It scrolls with the page.
- **Breakpoints (main site):** below `62rem` the rail moves under the first two columns and lists go from three columns to two. Below `42rem` everything is one column, the navigation wraps under the wordmark, and the timeline becomes a list under each year. The blog uses 1040px for margin layouts and 600px to 640px for one column.
- **No horizontal scroll** at 375px. Wide tables scroll inside their own block.

---

## 5. Components

### Header and navigation
One row: the wordmark at the left (1.45rem tall; on the blog, followed by the label "Blog" after a thin divider) and the navigation at the right. The row ends with a 2px `--fg` rule.

The navigation is the same on the two sites, in this order: **Home** (the main site), **Blog** (the blog's front page), **Archive** (the blog's archive), **Papers & Projects** (`/items/` on the main site). Links are Libre Franklin 500 in `--fg`, with an underline on hover. The link for the part of the site that the reader is in has `aria-current`, weight 700 and a 2px `--trans-fade` underline. When you add or rename a link, change the two sites together.

On the main site the row ends with the dark mode button: a moon in light mode, a sun in dark mode, with no border and a 44px target. Its label says what it does ("Switch to dark mode"). Below `42rem` it sits on the wordmark's row. Without JavaScript it is hidden and the page is light.

### Footer
A 1px `--fg` rule, then one row in the sans at `0.8rem` in `--muted`: the copyright line at the left, small links at the right. No disclaimer text.

### Labels
- **Eyebrow** (`.eyebrow`): pink, uppercase, over a headline. One per head.
- **Kicker** (`.kicker`): black, uppercase, over a 1px `--fg` rule. It opens a column or a small block ("About", "Areas of expertise", "Elsewhere").
- **Meta** (`.meta`): grey, normal case: dates, bylines, reading time.
- **Kind label**: pink, uppercase, `0.68rem` to `0.72rem`: Paper, Project, Education, Presentation.
- **Badge**: a small outlined note beside a kind label, such as "AI-assisted".

### Section head
A 2px `--fg` rule, then an h2 at the left and, when there is one, a small uppercase link or button at the right ("See all 6", "Show details").

### Tags and tool tags
Outlined, `1px solid --rule`, radius 3px, sans `0.7rem` to `0.75rem`, `--text-soft`. Tags that are links turn `--fg` with a `--fg` border on hover. On the home page, the tools of an area of expertise are tags under its description.

### Buttons
Rectangles with a 1px `--fg` border and radius 3px. Sans 700, `0.72rem` to `0.75rem`, uppercase, tracking `+0.05em`. Secondary: `--bg` with `--fg` text; hover fill `--card-fill`. Primary: `--fg` with `--on-fg` text; hover `--fg-hover`. A row has one primary button at most. Filters are plain text buttons; the active one has the `--trans-fade` underline.

### Further information link
A link block with a 1px `--fg` border and a 4px `--trans-pink` left edge: a pink label ("Further information"), a title in Newsreader 700, and one grey line that says where the link goes. Use it once on a page, for the one place the reader should go next.

### Lists and entries
- **Brief** (home page, Papers & Projects): kind label, title, a description cut to two lines. Three columns with hairlines between them. No images.
- **List row** (`/items/`): a small 3:2 image at the left (9.5rem wide; a pale blue-to-pink placeholder with the first letter when there is no image), then kind label with the year, title, description, and text links.
- **Post card** (blog): a 1px `--fg` rule on top, an optional 3:2 image, meta, title, subtitle, excerpt, tags. The whole card is the link.
- **Fact list** (Elsewhere): one row per link, the name in bold at the left and the value in grey at the right, hairlines between rows.
- **Expertise list**: a title in Newsreader, one description line in the sans, then tool tags; hairlines between items.

### Timeline (home page)
One timeline for everything with a date. Three columns: experience at the left (text aligned right), the year in the middle, education and presentations at the right. The middle column carries a 1px `--fg` line; each year sits on it in Newsreader 700 with a small `--trans-fade` mark under it. An entry is a date line in the sans, a title in Newsreader, and the organization in `--accent-blue`. An entry with a description has a small round plus mark after its title; a click on the title opens the description. A "Show details" button in the section head opens or closes them all. Entries of the same year are separated by a dotted `--rule` line; years by a hairline. On a phone the year comes first and its entries follow in one column. The data is in `_data/timeline.yml`.

### Portrait
A square photograph with square corners (`aspect-ratio: 1`, `object-fit: cover`, `object-position: 50% 28%`), with a one-line caption in the sans under it: the name in bold, then the credentials in grey. Serve responsive sizes with `srcset` (480, 800, 1200 wide), set `width` and `height`, and use `fetchpriority="high"` when it is at the top of the page. Write real alt text that describes the person and the setting.

### Articles (blog)
A flat page with a reading column of 38rem and wider pieces where a post asks for them. Block quotes have a 2px `--fg` left rule. Tables are in the sans with a black rule under the head and hairlines between rows. Code blocks sit between a black top rule and a hairline. Footnotes are numbered endnotes under a 1px `--fg` rule. Asides, margin notes, figures and the other post features are described in `AUTHORING.md` in the blog repository.

### Figures and charts (blog)
A chart or table starts with a 1px `--fg` rule and a bold title line in the sans (the figure number in grey, then the title). Notes and sources follow in small grey sans text. Charts are HTML with a data table under them that the reader can open. One series: `--fig-blue`, with the highlighted mark in `--fig-pink`. More than one series: `--series-1` to `--series-6` in order. In a line chart, the line nearest the pointer shows in its series color with the value of its nearest point, and a click makes it the focus line.

### Icons
Inline SVG sprite (`<symbol>` plus `<use>`), 1.6px round-capped strokes, sized `1em` and colored with `currentColor`. Do not use emoji. Arrows are icons from the sprite.

---

## 6. Decoration

There is no background art. The page is white, or `#121212` in dark mode. Nothing sits above the header: the 4px stripe of the trans flag's colors was removed in January 2027.

The only decoration is the trans flag's colors as thin lines:

- the 2px fade under the current page in the navigation and under the active filter;
- the reading progress bar on posts (3px, fixed to the top of the window);
- the small fade under each year of the timeline;
- the 4px pink left edge of the "Further information" link.

Do not add more. A new use needs a reason that one of these does not cover.

---

## 7. Motion

| Effect | Spec |
| --- | --- |
| Link and button hover | A change of color, underline or fill. No movement |
| Chart line under the pointer | Stroke color and width change over `0.12s` |
| Reading progress bar | Follows the scroll position |
| Details (timeline entry, data table, reveal) | Open and close at once |

There is no scroll reveal, no parallax, no tilt, no rotating text and no animated background. Never animate the wordmark.

**Required:** honor `prefers-reduced-motion`:

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation: none !important; transition: none !important; }
  html { scroll-behavior: auto; }
}
```

Content is never hidden until a script runs. A page must be complete and readable without JavaScript; scripts only add filters, search, the "Show details" button and chart behavior.

---

## 8. Content voice

- First person, plain, confident. Short sentences.
- Lead with what the person does for others, then credentials.
- No hype words, no jargon for its own sake, no emoji.
- Dates in `Mon YYYY` form. Labels in uppercase via CSS, not typed in caps.
- Keep private details (phone number, institutional email, former names, case specifics) off the page.

---

## 9. Starting a new page

1. On the main site, use `layout: default`. It loads the fonts, `paper.css`, the header, the footer and `paper.js`. A tool with its own styles and script does the same and adds its own files, as `/missouri-results/` and `/equation-workbench/` do. Keep the script in a separate file, so that Jekyll does not read double braces in it as Liquid. On the blog, extend `blog.layout`.
2. Put the content in a `.container`. Open the page with an eyebrow, an h1 and, if it helps, a standfirst (`.subtitle`).
3. Build the content from the components above. Open each section with a section head or a kicker. Separate items with hairlines, not boxes.
4. Use columns for short parallel content. Keep long text in a reading column.
5. Check at 375px and at desktop width, with reduced motion on, without JavaScript, and with keyboard focus (the indigo focus outline must stay visible).

### Checklist

- [ ] White page by default, text in `--fg`, `--text-soft` or `--muted`, links in `--accent-blue`
- [ ] Newsreader for titles, Source Serif 4 for reading, Libre Franklin for labels; no fourth font
- [ ] Rules and hairlines in place of cards; no shadows, glow, gradients as fills or pill shapes
- [ ] The shared header with its four links, and the current page marked with `aria-current`
- [ ] Trans colors only as the thin lines in section 6; never as text
- [ ] On the main site: checked in light and in dark mode, with no color outside the tokens
- [ ] No emoji; icons are inline SVG
- [ ] No section numbers and no hero that fills the screen
- [ ] Images have `width`, `height` and `alt`, and `srcset` where large
- [ ] No horizontal scroll at 375px
- [ ] Text contrast at 4.5:1 or more; chart marks at 3:1 or more
- [ ] Complete without JavaScript; motion off under `prefers-reduced-motion`

---

## 10. Wordmark

The mark is "bri." in outlined serif letters with a blue-to-pink gradient and a separate period. It is artwork, not text: never set it from a font.

**Files** (in `images/` on the main site)

| File | Use |
| --- | --- |
| `bri-wordmark-light.svg` | Light backgrounds. Gradient letters, Ink period. This is the variant the sites show |
| `bri-wordmark.svg` | Dark backgrounds. Gradient letters, Wordmark White period (`#e6e6ec`) |
| `bri-wordmark-mono.svg` | One color (`currentColor`). Favicons, footers, one-ink print, or any surface where the gradient cannot show |
| `favicon.svg`, `apple-touch-icon.png` | The mono "b." on an Ink tile |

On the main site, `_includes/wordmark.html` places the mark inline. On the blog, `resources/views/blog/partials/wordmark.blade.php` does the same. The period takes `--wm-period`: `#0a0e13` in light mode and `#e6e6ec` in dark mode, which gives the right variant on each page. Pass a unique `id` for each use on a page.

**Where it appears:** the header, once, 1.45rem tall. Everywhere else, write the name as text. The headline of the home page is the name in Newsreader, not the mark.

**Clear space:** keep a margin on every side at least as wide as the period (about one fifth of the mark's height). Nothing sits inside it.

**Minimum height:** 20 px on screen for the color versions, 14 px for mono. Below that, use the "b." favicon form.

**Do not:**

- Re-type the mark in any font.
- Change the gradient's colors, direction, or stops, or apply it to some letters only.
- Give the period the gradient, or color the letters flat while the period stays colored (that is the mono version).
- Add a stroke, shadow, glow, bevel, or other effect to the mark.
- Rotate, skew, or stretch it. Scale it in proportion only.
- Put it on a busy image without a dark or light scrim.
- Attach a surname, capital letter, or tagline to it. (The blog's "Blog" label is a separate link after a divider, outside the clear space.)
- Animate it.

**Accessibility**

- Inline marks are `aria-hidden="true"` when the surrounding link carries the label. The header link on the main site uses `aria-label="Brianna Imm, home"`.
- As an `<img>`, use `alt="bri."`, or `alt="Brianna Imm, home"` when it links home.
- On a white page the pastel letters are decorative contrast only. The name must also appear as live text on the page. The home page headline does this.

---

## 11. Known loose ends

- Google Fonts is loaded from a third party. For stricter privacy, self-host the three families.
- The two sites define the same tokens in separate stylesheets. Nothing checks that they agree.
- On the blog, the accents and fonts can be changed in Site settings, but `--fig-blue`, `--fig-pink` and the series colors are fixed.
- `/personal-styling/` still uses the earlier design. `/election/` and `/fm27-guides/` have styles of their own.
- The blog has no dark mode. Browser storage is separate for each subdomain, so a choice made on the main site does not reach it.
- The series colors have no dark values yet. They are used only on the blog.
- The image placeholder on `/items/` (`--placeholder`) is a faint blue-to-pink tint. It is the one gradient fill on the site.
