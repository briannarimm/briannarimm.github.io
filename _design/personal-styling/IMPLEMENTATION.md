# Implementation notes

How to rebuild the live `/personal-styling/` page to match `prototype/` inside this repo.

## 1. Files

| File | Action |
| --- | --- |
| `personal-styling/index.html` | Rewrite. Keep the front matter, `layout: default`, and the permalink. Update `description`: it no longer describes a step-by-step guide. |
| `personal-styling/styling.css` | Rewrite. Site tokens only, plus the few page-scoped tokens in section 2. |
| `personal-styling/styling.js` | New. Move all page script here; the live page's inline tab script goes away. |
| `_includes/sprite.html` | Add symbols: the nine product icons, pencil, close, menu, plus, minus, check, chevron up, chevron down. |
| `_includes/head.html` | Small changes for the motion setting and a per-page manifest. See sections 4 and 5. |
| `style.css` | Add the `data-motion="reduce"` rule next to the existing reduced-motion block. See section 4. |
| `DESIGN.md` | Document the new components once they are built: segmented switch, floating menu, switch control, checklist, calendar, suggestion box, modal, technique animations, motion setting. |
| `_data/sitemap.yml` | Already lists `/personal-styling/`. No change. |

Do not publish anything from `_design/`.

### What to remove from the live page

| Live section | Fate |
| --- | --- |
| 01 My hair | Remove. One line survives as the Hair subtitle. |
| 02 Why the ends frizz | Remove. |
| 03 What I use | Becomes 01, as an editable ruled list. |
| 04 My week | Becomes 02, as a calendar. |
| 05 Wash day, step by step | Becomes 03, as a checklist. |
| 06 Drying | Merged into 04 Drying and after (left box). |
| 07 Between washes and overnight | Merged into 04 Drying and after (right box). |
| 08 When something goes wrong | Becomes 05 Troubleshooting, as a dropdown. |
| 09 The long run | Remove. The trim interval moves under the calendar. |
| 10 Sources | Remove. |
| Makeup "coming soon" panel | Replace with Inventory and Routines. |
| `.lead` paragraph under the title | Replace with the short subtitle. |

## 2. Tokens

The prototype defines its own short token names. Use the site's.

| Prototype | Site token | Note |
| --- | --- | --- |
| `--bg`, `--fg`, `--muted` | same | |
| `--ab` | `--accent-blue` | |
| `--ap` | `--accent-pink` | |
| `--bd` | `--border` | The prototype's value is slightly stronger. Use the site's. |
| `--btn` | `--grad` | The prototype darkens the gradient on light. Use `--grad` as is. |
| `--sh` | `--shadow-1` | |
| `--card` (a gradient) | `--card-fill` | |
| `--soft` | `--card` | |
| `--rule` | `--fg` | |
| `--solid` | none | New, page-scoped. An opaque surface for the menu, modal, and suggestion lists, which sit over content and cannot be glass. `#121820` on dark, `#fbf9f4` on light. |
| `--tb`, `--tp` | none | New, page-scoped. Blue and pink tints for calendar events, focus glow, and icon labels: `rgba(165,197,226,.16)` and `rgba(227,183,195,.16)` on dark, `.38` and `.42` on light. |
| `--blob`, `.blob` elements | none | Drop. Use the site's `background.html` aurora. |

Scope the three new tokens to `.styling`. If a second page needs them, promote them to `style.css` and add them to `DESIGN.md`.

Fonts, the focus ring color (`--c`), radii, and the gradient-button depth (`--btn-depth`) come from the site. The prototype hardcodes a focus color; use `--c`.

## 3. Where the prototype and DESIGN.md disagree

| Topic | DESIGN.md | Prototype | Do this |
| --- | --- | --- | --- |
| Theme control | A labeled pill in the header nav | A Dark mode switch inside the floating menu | Brianna asked for the settings to live in the hamburger menu and asked for the header buttons to be hidden. Put the switch in the menu, driving the same `theme` key and `data-theme` attribute and the same `theme-color` meta update that `script.js` does. Hide the header toggle on this page only. Confirm with her (open question 3). |
| Theme default | Dark unless the system or the user says light | Same | No conflict. Concept B was drawn on the light theme, which is why most screenshots are light. Both themes are required. |
| Scroll reveal | `.reveal`, 28px, 0.8s, threshold 0.15, stagger | Its own `.rv` class | Use the site's `.reveal` and `script.js`. |
| Hover lift | 2px | 2px on buttons; 4 to 6px on calendar days and inventory cards | Keep the prototype's larger lifts on those two. Brianna asked for more motion on this page. |
| Card tilt | Pointer-driven 8deg tilt on linked cards | A fixed half-degree tilt on inventory card hover | Either is fine. Do not apply pointer tilt to cards that contain form controls. |
| Reduced motion | System setting only | System setting plus a switch | Add the switch. See section 4. |
| Aurora | Three blobs from `background.html` | Two page-local blobs | Use the site's. |
| Icons | Sprite with `<use>` | Inline path strings in JS | Use the sprite. |
| Content voice | First person, plain, short | Clipped notes ("Scalp only. Rotate.") | Keep the clipped notes. The page is Brianna's own reference and she asked for the copy to be cut hard. |
| Manifest | One site manifest | A page manifest | See section 5. |

## 4. Reduce motion setting

1. In `_includes/head.html`, in the script that applies the stored theme before first paint, also read `localStorage.motion`. If it is `"reduce"`, set `data-motion="reduce"` on `<html>`.
2. In `style.css`, repeat the existing `prefers-reduced-motion` block under `:root[data-motion="reduce"]`.
3. In `script.js`, the pointer-driven effects check `prefers-reduced-motion`. Make them check the attribute as well.
4. In the page script, make the switch show "on" when either the attribute or the system setting is active. Smooth scrolling from the menu links follows the same test.
5. Countdown ticks and progress still update when motion is off. Only the easing goes.

These are site-wide changes with a single page using them. Keep them small.

## 5. Install (PWA)

Brianna asked for install on phone home screens and on desktop.

- The site already links `/site.webmanifest` (scope `/`, start URL `/`). To install this page as its own app it needs its own manifest with `start_url` and `scope` of `/personal-styling/`, `display: standalone`, and the site's 192 and 512 PNG icons. `head.html` hardcodes the manifest link, so add a front-matter override (for example `manifest: /personal-styling/styling.webmanifest`) that falls back to the site manifest.
- Add a service worker at `/personal-styling/sw.js`, registered only on `https:`, scoped to `/personal-styling/`. `/election/` already ships a page-scoped worker; follow how it is registered there. Cache the page, its CSS and JS, the fonts if self-hosted, and the icons. Use network-first for the HTML so edits to the page show up.
- The prototype's `sw.js` and `manifest.webmanifest` show the idea only. They were not tested: the prototype was never served from a real origin with a real install prompt.
- iOS has no install prompt. Keep the menu's note about Share and Add to Home Screen.

Whether the app name and icon should be the site's or their own is open question 8.

## 6. Structure of the page script

Suggested, not required:

- Render from data. Keep the hair defaults and the makeup seed data in one clearly marked block or a JSON file under `personal-styling/`, apart from the logic, so replacing placeholder data is a data edit.
- One storage helper with `try/catch`, a memory fallback, and a data version.
- Update the checklist in place when a box is ticked. Re-rendering the list kills the tick animation and loses focus.
- Do not re-render a step card while the user types in it.
- Build HTML with DOM methods or escape every user-entered string. Product names, notes, and pasted image links are user input. Accept only `https:` image links, and never put a pasted link into `innerHTML` or a `style` attribute unescaped.
- Without JavaScript the page should still show the hair content as plain lists: products, the default week, the steps, the drying notes, the fixes. Render that in the HTML and let the script take it over. The Makeup tab can say it needs JavaScript.

## 7. Known gaps in the prototype

Fix these in the real build; do not copy them.

- Suggestion boxes are mouse-only. No arrow keys and no ARIA combobox roles.
- The Hair / Makeup switch lacks `aria-controls`, roving `tabindex`, and arrow keys. The live page has them; keep them.
- Focus does not return to the opening button when a modal closes.
- The menu panel does not move focus into itself when it opens.
- Reorder and timer buttons are 36px.
- Photos over about 200 KB are lost on reload.
- New product types fall under the Base filter.
- Deleting the last routine empties it without removing it.
- No confirmation before Remove, Delete routine, or Reset. Add an undo or a confirm.
- The calendar's "today" does not update if the page stays open past midnight.
- The timer uses `setInterval` and drifts when the tab is in the background. Compute time left from a start timestamp. Consider the Wake Lock API so the screen stays on during a routine.
- Not tested in Safari or Firefox, on a real device, or with a screen reader.
- `backdrop-filter` on the modal backdrop needs a fallback where unsupported.

## 8. Acceptance checks

Run these locally (`bundle exec jekyll serve`). Do not set up GitHub Actions for them.

Layout and theme
- [ ] Matches the screenshots at 1280px and 390px, in both themes.
- [ ] No horizontal scroll at 375px.
- [ ] Switching tabs never changes the theme. Setting the theme here changes it on the rest of the site, and the reverse.
- [ ] `DESIGN.md` checklist passes: tokens, two fonts, no emoji, no gradient text, pastels never used as text on light, AA contrast.

Hair
- [ ] Editing a product's name changes the matching wash day step without a reload.
- [ ] Removing a product leaves its step reading "No product set".
- [ ] Changing a day on the calendar survives a reload. Clicking a wash event opens the checklist on that kind with no boxes ticked.
- [ ] The calendar is seven columns on desktop and a stacked list on a phone.
- [ ] Ticking a step advances the highlighted step, the progress bar, and the animation card.
- [ ] Drying and after shows the toggle box on the left and Refresh and Sleep on the right.
- [ ] Troubleshooting is one dropdown and one answer.
- [ ] There is no "The long run" section, no sources, and no photos.

Makeup
- [ ] A product can be added, edited, and removed. Brand, product, shade, and type suggest as you type and accept new values.
- [ ] A photo can be set by drag and drop, by file picker, and by pasted link, and it is still there after a reload.
- [ ] The swatch color can be overridden from the card and from the modal, and reset to automatic.
- [ ] A routine can be created, renamed, reordered, and deleted. Steps can be added, removed, linked to a product, and given a technique, a zone, and a timer.
- [ ] In Run mode the timer counts down, moves to the next step by itself, and Pause, Back, Skip, and Restart work.
- [ ] The face map lights the current zone and keeps finished zones lit.
- [ ] Placeholder content is replaced from Brianna's document, or the placeholder notice is still showing.

Motion and access
- [ ] With the Reduce motion switch on, or the system setting on, nothing animates and nothing stays hidden.
- [ ] Every technique animation has a text caption and a readable still frame.
- [ ] Every control is reachable and usable by keyboard, with a visible focus ring. Modals trap focus and return it.
- [ ] The page still shows the hair content with JavaScript off.

Install
- [ ] The Install button appears in Chrome and installs the page as an app that opens at `/personal-styling/`.
- [ ] The page loads offline after one visit.

## 9. Open questions for Brianna

Ask before deciding. Each has a default so work is not blocked.

1. **Product document.** The makeup inventory and routines are to be built from her product document, which the design phase never had. Default: build with seed data kept apart from the code and keep the placeholder notice.
2. **Face picture and tracing.** She said she would provide them for the face map. Decide with her how it is stored, since it is a picture of her face on a public site: a traced outline only, or the photo as well. Default: keep the generic outline.
3. **Header theme toggle.** Hide it on this page now that the switch is in the menu, or keep both in sync? Default: hide it on this page only.
4. **Research.** Her brief asks for a comprehensive brand list, per-brand product and shade suggestions, and researched timer presets. During design she said not to research. Confirm she wants the research done now, and how to show where each fact came from. Default: no research until she says so.
5. **Wash kind switch.** Repair / Regular / Scalp on the checklist was the designer's idea. Keep it, or show one list? Default: keep it.
6. **Reduce motion switch.** Should turning it off override a system setting that asks for reduced motion? Default: no.
7. **Backup.** Does she want export and import of her data, given that it lives in one browser? Default: build it if time allows; it is small.
8. **App identity.** When installed, should the app be named and iconed as the site ("bri.") or as "Personal styling" with its own icon? Default: the site's icons, the name "Personal styling".
9. **Copy.** She said more definite copy notes would come in the build session. Ask for them before polishing any text.
10. **Final animation art.** The technique animations are schematic placeholders. Does she want them refined, replaced with drawn art, or left as they are?
