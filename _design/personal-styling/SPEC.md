# Spec

What the redesigned `/personal-styling/` page looks like and does. Token names in this file are the site's (`--accent-blue`, `--border`, and so on), not the prototype's. `IMPLEMENTATION.md` section 2 maps one to the other.

## 1. Page frame

The page keeps the site layout: sticky header, aurora background, footer. Inside the main column, top to bottom:

1. Breadcrumb link to Home, with the `#arrow-left` sprite icon. The arrow slides 4px left on hover.
2. Masthead: eyebrow "Guides", `h1` "Personal styling" in Merriweather, one line of subtitle, and the Hair / Makeup switch on the right. A 2px rule in `--fg` closes the masthead and draws in from the left on load.
3. The active tab's sections.

Subtitles: Hair is "Thick, coarse, wavy, highlighted. Frizz lives at the ends." Makeup is "Inventory, routines, timers."

Content width is the site container. The prototype uses 1120px; use whatever the site container is.

### Hair / Makeup switch

A segmented control: one pill-shaped track holding two buttons, with a thumb that slides under the active one. Brianna asked for the active side to look pressed in, and separately said she likes this grouped switch.

- Track: `--card` fill, 1px `--border`, 4px padding, fully rounded.
- Thumb: `--grad` fill, pressed-in shadow `inset 0 3px 6px rgba(0,0,0,.35), inset 0 -1px 0 rgba(255,255,255,.4)`. It slides with a slight overshoot (`.45s cubic-bezier(.3,1.4,.5,1)`).
- Active label is Ink `#0a0e13`; inactive is `--muted`.
- Keep the live page's tab semantics: `role="tablist"`, `role="tab"`, `aria-selected`, `aria-controls`, roving `tabindex`, arrow-key movement.
- Both tabs live on one page, so switching never reloads and never changes the theme. This fixes a problem Brianna saw when the tabs were separate pages. The active tab is mirrored in the URL hash (`#hair`, `#makeup`) so a reload returns to it.

### Floating menu

Brianna asked for one hamburger menu, on the left, that floats while scrolling and holds both the section links and the settings.

- A 54px round button, opaque surface, 1px `--border`, drop shadow. Three lines that morph into an X when open.
- Position: fixed. Under 1320px wide it sits at the bottom left, 16px from each edge, and the panel opens upward. At 1320px and wider it sits in the left gutter beside the content, below the sticky header, and the panel opens downward.
- Panel: 280px wide, opaque surface, 18px radius. It holds:
  - "On this page": numbered links to the active tab's sections. Choosing one closes the panel and scrolls to the section.
  - "Settings": a Dark mode switch, a Reduce motion switch, and an Install app button.
- The switches are `role="switch"` buttons with a sliding knob.
- Install app shows only when the browser fires `beforeinstallprompt`. Otherwise a short note stays in its place: "Install appears here when your browser offers it. On iPhone: Share, then Add to Home Screen."
- It closes on Escape, on a click outside, and after a section link is chosen.
- Leave enough bottom padding on the page that the button never covers the last control.

### Section heading

Unchanged from the site pattern: Merriweather `h2` with a small superscript number in `--accent-blue`. Controls that belong to the section (Add a product, a pill group) sit on the same row, right-aligned, and wrap under the heading on narrow screens.

## 2. Hair tab

Five sections, in this order.

### 01 What I use

A ruled list, one product per row. Not cards.

- A 2px `--fg` rule on top; a 1px `--border` rule between rows.
- Row contents, left to right: line icon, role label (uppercase eyebrow in `--accent-pink`, fixed 96px), product name (bold), usage note (`--muted`), edit button (44px round, pencil icon).
- Rows wrap on narrow screens: name and note drop under the icon and label.
- Hover: the row gets a `--card` tint and shifts right slightly; the icon tips and lifts.
- Heading-row controls: Reset (ghost button) and Add a product (gradient button).
- Icons are simple bottle, jar, tube, pump, and towel outlines in `--accent-blue`, with the label area filled in a pink tint. The towel is three stacked folded towels; Brianna rejected an earlier towel icon as odd-looking. The nine icon shapes are in `prototype/app.js` (the `P` object). Move them into the sprite.

**Editing.** The edit button opens a modal with Role, Product, How I use it, and an icon picker, plus Save and Remove. Add a product opens the same modal, empty. Reset restores the defaults. A line under the modal title says: "Wash day steps that use this product update when you save."

### 02 My week

A calendar week, Monday to Sunday. Brianna rejected a table and then a carousel; she asked for something responsive that looks like a week on a calendar with events, spaced out the way the routine runs.

- Desktop: seven equal columns. Each day is a card with the day name on top, one event block, and a small menu underneath for changing that day.
- Under 900px: the days stack into rows, with day name left, event in the middle, menu right.
- Today's card has an `--accent-blue` outline and the word "today".
- Event kinds and looks:

| Kind | Label | Look |
| --- | --- | --- |
| `repair` | Repair wash | Pink tint, 4px pink left edge |
| `regular` | Regular wash | Blue tint, 4px blue left edge |
| `nizoral` | Scalp wash | No fill, dashed blue outline, 4px blue left edge |
| `refresh` | Refresh | `--card` fill, quiet |
| `off` | Off | Empty |

- Default week: regular wash Monday and Thursday, repair wash Friday, refresh on the other four days. Brianna gave these as examples, "not set in stone", which is why each day has a menu.
- The three wash kinds are buttons. Clicking one sets the Wash day checklist to that kind, clears its checks, and scrolls to it. They show "Open checklist" at the bottom.
- A summary line sits under the grid: counts per kind, then "Dusting trim every 8–12 weeks."
- Events rise in with a 60ms stagger. Day cards lift 4px on hover (desktop only).

### 03 Wash day

A checklist. Brianna asked for a checklist that updates automatically from the products.

- Heading-row control: a pill group, Repair / Regular / Scalp. This switch is the designer's addition, not something Brianna asked for; see open question 5.
- Two columns on desktop. Left: progress bar, "n of m done", the steps, and a Start over button. Right: a sticky card with the technique animation for the current step. One column under 800px, with the animation card after the list.
- Each step is a label wrapping a visually hidden checkbox: a 30px rounded box, the step title (bold), the product line (uppercase eyebrow in `--accent-pink`), and a one-line instruction (`--muted`).
- The product line is read from "What I use" by product id, so editing a product there changes the text here. A step whose product was removed reads "No product set". Steps with no product show a tool or a note instead ("Fingers or wide-tooth comb", "Optional", "Air-dry or diffuse").
- The current step is the first unchecked one. It gets an `--accent-blue` outline and a `--card` fill.
- Checking a step: the box fills blue, pops and tilts slightly, the tick draws itself, the title gets a strikethrough, the row dims to 50%, the progress bar grows, and the animation card swaps to the next step.
- When every step is checked the card reads "All steps checked. Hands off until dry."

Steps by wash kind are in `DATA.md` section 2.

### 04 Drying and after

Two boxes side by side, stacked under 800px. Brianna specified this split.

- Left box: a Diffuse / Air-dry pill toggle. Below it, the chosen method's label, title, and instruction, with its technique animation on the right.
- Right box: Refresh ("Between washes") on top and Sleep ("Overnight") below, separated by a hairline. No toggle.

### 05 Troubleshooting

A dropdown and one answer. Brianna asked for a dropdown or selection box in place of the grid.

- Label "What went wrong", then a styled native `<select>` (max 420px) listing the seven problems.
- Below it, a card with the eyebrow "Fix", the problem as a title, and the fix. The card content rises in when the choice changes.

There is no section 06. "The long run" is removed at Brianna's request. Its one useful line, the trim interval, now sits under the calendar.

## 3. Makeup tab

A line of muted text at the top says the content is placeholder and that edits stay in this browser. Keep an equivalent line until real content replaces the placeholders.

### 01 Inventory

- Filter chips: All, Base, Cheeks, Eyes, Lips, each with a count. The active chip is filled `--accent-blue`.
- Add a product (gradient button) in the heading row. It opens a modal. Brianna asked for a button and a modal in place of an always-open panel.
- Card grid, `repeat(auto-fill, minmax(250px, 1fr))`. Each card:
  - Photo well, 120px tall. Shows the product photo if there is one, otherwise the words "Your photo" on a blue-to-pink tint.
  - Swatch: a 44px circle overlapping the bottom right of the well. It is a color input. Clicking it opens the color picker and overrides the swatch color in place. Brianna asked for this override.
  - Brand (eyebrow), product name, "type · shade", notes.
  - Edit button (pencil) at the bottom right.
- Hover: the card lifts 6px and tilts half a degree; the swatch grows.

**Add / edit modal.** Fields in order:

1. Brand: text box with suggestions.
2. Product: text box with suggestions that depend on the brand.
3. Shade: text box with suggestions taken from existing cards with the same brand and product.
4. Type: text box with suggestions. Brianna asked for a custom text box that auto-populates suggestions, not chips.
5. Swatch color: color circle, a status line ("Auto: default swatch" or "Custom #hex"), and an Auto button that clears the override.
6. Photo: a dashed drop zone that accepts drag and drop, a "Choose a file" button, and below it a field to paste an image link. All three were requested. A thumbnail appears once a photo is set.
7. Notes, optional.
8. Save (or "Add to inventory"), and Remove when editing.

**Suggestion boxes.** Every suggestion field is a free-text input with a list below it:

- The list opens on focus and filters as the user types. It shows at most eight matches.
- Each row can carry a muted tag on the right ("catalog", a group name, "from your cards").
- When the typed text matches nothing exactly, a last row offers: Use "typed text", tagged "new, saved to your list". New brands and types are remembered and offered next time.
- Brands with a product catalog are tagged "catalog". Choosing one fills the Product suggestions with that brand's products.
- Implement these as proper comboboxes (`role="combobox"`, `aria-expanded`, `aria-controls`, `aria-activedescendant`, arrow keys, Enter, Escape). The prototype's version is mouse-only and is not good enough to ship.

### 02 Routines

- Heading-row control: a Run / Edit pill toggle.
- A row of routine chips, each showing its name and total time (or "draft" if it has no steps), plus "+ New routine".

**Run mode.** Two columns on desktop, one under 800px.

- Left card: routine name and total time, then the step rail: number, step name, duration. The current step is outlined, earlier steps are dimmed, and any step can be clicked to jump to it.
- Right card:
  - Countdown ring, 170px, with the time left in Merriweather in the middle. The ring empties as time runs. While running it pulses gently.
  - Step name and note.
  - Linked product, if any, as a pill with its swatch color.
  - Two visuals side by side: the face map and the technique animation, each with a caption.
  - Controls: Start / Pause, Back, Skip, Restart.
- When a step's timer reaches zero the routine moves to the next step by itself. Brianna's words: the routine should flow as you do it.
- A routine with no steps shows an empty state with a button that switches to Edit.

**Face map.** An outline of a face with colored zones: whole face, under eyes, cheek hollows, cheeks, cheekbones, lips. Zones from finished steps stay lit at 60%. The current step's zone pulses. Zones not reached yet sit at 10%. The prototype's face is a generic oval, and a caption says so. Brianna will supply her own face picture and tracing to replace it; see open question 2.

**Edit mode.**

- Routine name field, with step count and total time on the right.
- A flow bar: one segment per step, each as wide as its share of the total time.
- One card per step with:
  - Move up and Move down buttons.
  - Step name and Note text fields.
  - Linked product (a select listing the inventory), Technique (select), Face zone (select).
  - A timer with minus and plus buttons that change it by 15 seconds, from 0:15 up to 30:00.
  - Remove.
- Under the cards: Add a step, Run it, Delete routine.
- Typing in a text field must not rebuild the card and steal focus. Structural changes (move, add, remove, timer) can re-render.

## 4. Technique animations

Brianna asked for visuals that work as instructional aids: an animation showing the best way to apply a product, such as blotting with fingers or using a brush. She said placeholders are fine at this stage.

The prototype has fourteen small looping SVG animations. They are schematic: hair is three wavy lines, hands and tools are pink shapes. Each one shows a single motion.

| Key | Used for | Motion |
| --- | --- | --- |
| `glide` | Bond repair, condition, gel | Two palms slide down either side of the strands (praying hands) |
| `scrunch` | Squeeze | A cupped hand rises from below and the strands compress |
| `massage` | Shampoo | Three fingertips circle on a scalp outline |
| `comb` | Detangle | A comb makes three passes, starting at the ends and starting higher each time |
| `rinse` | Rinse cool | Water lines fall over the strands |
| `spray` | Leave-in | Mist drifts from a bottle toward the strands |
| `diffuse` | Diffuse | A bowl lifts the strands, holds, and lowers |
| `airdry` | Air-dry, checklist finished | Strands sway under a root clip |
| `drops` | Oil | Drops fall into a cupped palm |
| `sleep` | Not placed yet | A top knot pulses on a head outline |
| `dab` | Makeup: fingers | A fingertip taps three points along a cheek curve |
| `bounce` | Makeup: sponge | A sponge shape taps the same three points, faster |
| `sweep` | Makeup: brush | A brush sweeps up a diagonal and back, leaving a stroke |
| `line` | Makeup: bullet | A lip outline draws itself |

Rules for these:

- Every animation card carries a short caption stating the technique in words, so the instruction survives when motion is off.
- Under reduced motion they render as a still frame. Check that each still frame is readable by itself.
- Each SVG has `role="img"` and a label.
- They are placeholders. Final art may replace them later with the same keys and the same slots.

## 5. Motion

Brianna said the first draft did not have enough animation or visual interest. She asked for scroll-triggered events and modals that "pop up with flair". The table lists everything the prototype does. Use the site's existing reveal and hover specs from `DESIGN.md` section 7 where they cover the same effect.

| Where | Effect |
| --- | --- |
| Masthead | Title and subtitle rise in; the rule draws from the left over 1s |
| Sections | Fade and rise on scroll (use the site's `.reveal`) |
| Tab switch | Thumb slides with overshoot |
| Menu button | Lines morph to an X; the panel pops from the button's corner |
| Buttons | Lift 2px on hover; gradient buttons get one light sweep across |
| Round icon buttons | Tilt and grow slightly on hover |
| Product rows | Tint, shift, icon tips |
| Calendar | Events stagger in; day cards lift |
| Checklist | Box pops, tick draws, bar grows, animation card swaps |
| Content swaps (drying, fix, routine step) | New content rises in over .45s |
| Inventory cards | Stagger in; lift and tilt on hover; swatch grows |
| Modal | Opens with scale, rise, slight rotation, and overshoot (`.5s cubic-bezier(.2,1.5,.4,1)`); backdrop fades in and blurs the page; fields stagger in; closes with a quick fade and drop |
| Suggestion lists | Rise in |
| Drop zone | Grows 2% and tints while a file is dragged over it |
| Timer ring | Stroke shrinks linearly; the ring pulses while running |
| Face zones | Current zone pulses; finished zones fade up |
| Flow bar | Segments resize with overshoot |
| Switches | Knob slides with overshoot |

**Reduce motion.** Two inputs turn motion off: the system setting, and the Reduce motion switch in the menu. When either is on, every animation and transition above is off, nothing is left hidden, and smooth scrolling is off. The countdown still counts. The switch must be able to turn motion off when the system setting allows it; it cannot turn motion on against the system setting unless Brianna says so (open question 6).

## 6. Accessibility

- All targets are at least 44px, except the 36px reorder and timer buttons in routine Edit mode. Enlarge those or give them 44px hit areas.
- The indigo focus ring from `DESIGN.md` must show on every control, including the custom checkbox, the swatch inputs, and suggestion rows.
- Modals use `<dialog>` with `showModal()`. Return focus to the button that opened the modal when it closes.
- The countdown text is not a live region. Announce step changes, not every second.
- Text contrast: accents used as text are `--accent-blue` and `--accent-pink`, which switch with the theme. The pastels are fills only.
- Event kinds on the calendar differ by label as well as color.
- The page must work at 375px with no horizontal scroll. The prototype was checked at 390px.
