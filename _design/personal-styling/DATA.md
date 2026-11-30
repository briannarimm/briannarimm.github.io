# Data and content

Content, data shapes, and browser storage for the redesigned page. The full default data sets are in `prototype/app.js`; this file says what each one is, what shape it has, and how far to trust it.

## 1. Storage

There is no server. Everything the user edits is kept in the browser.

The prototype uses `localStorage`:

| Key | Holds | Notes |
| --- | --- | --- |
| `theme` | `"light"` or `"dark"` | The site's existing key. `_includes/head.html` already reads it before first paint. Do not add a second theme key. |
| `motion` | `"reduce"` or `"full"` | New. Absent means follow the system setting. |
| `ps:kit` | Hair products | Array, see section 2 |
| `ps:week` | Calendar | Array of seven event kinds, Monday first |
| `ps:wash` | Checklist | `{ type, done }` |
| `ps:dry` | Drying toggle | `0` (diffuse) or `1` (air-dry) |
| `ps:inv` | Makeup inventory | Array, see section 3 |
| `ps:xb`, `ps:xt` | Brands and types the user added | Arrays of strings |
| `ps:rts` | Routines | Array, see section 3 |
| `ps:rid` | Selected routine id | String |

Requirements for the real build:

- Wrap every read and write in `try/catch` and fall back to in-memory state. Storage can be unavailable or full.
- Keep the `ps:` prefix so these keys cannot collide with other pages on the domain.
- Version the stored data (for example a `ps:v` key) so a later change in shape can migrate or reset cleanly.
- Photos do not belong in `localStorage`. The prototype stores a photo as a data URL and silently drops any over about 200 KB on save, so an uploaded photo can disappear after a reload. Store photo blobs in IndexedDB, or downscale them to a small thumbnail first. A pasted image link is stored as the URL.
- Data lives in one browser on one device. An export and import of all `ps:` data as a JSON file would let Brianna back it up and move it between phone and laptop. She has not asked for this; raise it with her (open question 7).

## 2. Hair content

This content is real. It is the live page's content cut down to products, usage, and notes. Brianna has said she will bring more definite copy notes to the build session, so expect edits, but do not rewrite it on your own and do not add back the explanations that were removed.

### Products (`ps:kit`)

```js
{ id: "gel", icon: "pump", tag: "Gel", name: "Not Your Mother’s Curl Talk Sculpting Gel", use: "Praying hands, then scrunch up. Forms the cast." }
```

`id` is stable and is what checklist steps point at. `icon` is one of `tube`, `jar`, `spray`, `pump`, `drop`, `towel`, `duo`, `can`, `scalp`. Products the user adds get a generated id and are not referenced by any step.

| id | Role | Product | Use |
| --- | --- | --- | --- |
| `bond` | Bond repair | Olaplex No.3PLUS | Before shampoo, mid-lengths and ends. Weekly. |
| `mask` | Weekly mask | Briogeo Don’t Despair, Repair! | In place of conditioner. 10+ minutes. |
| `leavein` | Leave-in | OUAI St. Barts Detangling & Frizz Control | Ends, on wet hair. Doubles as heat protectant. |
| `gel` | Gel | Not Your Mother’s Curl Talk Sculpting Gel | Praying hands, then scrunch up. Forms the cast. |
| `oil` | Oil | Olaplex No.7 Bonding Oil | 2–3 drops on dry ends to soften the cast. |
| `towel` | Towel | Kitsch XL Quick-Dry Wrap | Squeeze out water. Never rub. |
| `wash` | Daily wash | Aussie Miracle Curls | Shampoo on the scalp, conditioner on the ends. |
| `extras` | Extras | Aussie 3 Minute + Ultrawonder | Detangler on non-mask days. Ultrawonder to refresh. |
| `scalp` | Scalp | Nizoral and Head & Shoulders | Scalp only. Rotate, never both in one day. |

### Week (`ps:week`)

Seven strings, Monday first, each one of `repair`, `regular`, `nizoral`, `refresh`, `off`.

Default: `["regular","refresh","refresh","regular","repair","refresh","refresh"]`.

Event notes shown on the calendar:

| Kind | Label | Note |
| --- | --- | --- |
| `repair` | Repair wash | Bond repair, shampoo, mask, style. |
| `regular` | Regular wash | Shampoo, conditioner, style. |
| `nizoral` | Scalp wash | Nizoral replaces shampoo. |
| `refresh` | Refresh | No shampoo. Mist, leave-in, scrunch, oil. |
| `off` | Off | (none) |

The live page's schedule guidance was: repair wash once a week, regular wash once or twice, refresh in between, Nizoral once or twice a week in place of shampoo while flaky and then about weekly, dusting trim every 8 to 12 weeks. The default week follows that. `off` is the designer's addition so a day can be left empty.

### Wash day steps (`ps:wash`)

State: `{ type: "repair" | "regular" | "nizoral", done: { [stepId]: true } }`. Changing `type` clears `done`.

Each step: `id`, title, either `ref` (a product id) or `tool` (fixed text), an instruction, an animation key, and an animation caption.

| # | id | Title | Product or tool | Instruction | Animation | Caption |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `bond` | Bond repair | `bond` | On wet hair, in sections, mid-lengths to ends. Leave per label, then shampoo. | `glide` | Palms flat. Glide down each section. |
| 2 | `shampoo` | Shampoo the scalp | `wash`; `scalp` on a scalp wash | Scalp only. The rinse cleans the lengths. | `massage` | Fingertips, small circles, scalp only. |
| 3 | `cond` | Condition the ends | `mask` on a repair wash; otherwise `wash` | Repair: Mid-length down. 10+ minutes under a shower cap. Otherwise: Mid-length down. | `glide` | Smooth from mid-length to ends. |
| 4 | `detangle` | Detangle | Fingers or wide-tooth comb | Only while conditioner is in. Ends first, then up. | `comb` | Start at the ends. Work up. |
| 5 | `rinse` | Rinse cool | Optional | Finish with a cool rinse. | `rinse` | Cool water to finish. |
| 6 | `squeeze` | Squeeze | `towel` | Head flipped, scrunch into the towel. Leave it very wet. | `scrunch` | Cup and squeeze up. Never rub. |
| 7 | `leavein` | Leave-in | `leavein` | Sections, mostly on the ends. No separate heat protectant. | `spray` | Mist the ends, section by section. |
| 8 | `gel` | Gel | `gel` | Praying hands, scrunch up. A quarter-size per section, more if loose. | `glide` | Praying hands down, then scrunch up. |
| 9 | `dry` | Dry, hands off | Air-dry or diffuse | Don’t touch until completely dry. | `diffuse` | Cup, lift, hold. Hands off. |
| 10 | `sotc` | Scrunch out the crunch | `oil` | 2–3 drops warmed in palms. Scrunch up until soft. | `drops` | Warm the drops in your palms first. |

Step 1 appears only on a repair wash. A regular or scalp wash has nine steps.

The instructions come from the live page. The animation captions were written for the prototype by condensing those instructions; Brianna has not reviewed them line by line.

### Drying and after

| Label | Title | Text | Animation |
| --- | --- | --- | --- |
| Drying | Diffuse | Medium heat, low speed. Head flipped, cup a section, hold 30–60 seconds. Roots and underside first. Stop at 80–90% dry. | `diffuse` |
| Drying | Air-dry | Clip roots up for lift. Never sleep on wet hair. | `airdry` |
| Between washes | Refresh | Mist to damp. Leave-in on frizzy sections, scrunch, drop of oil. Lost shape: re-wet, a little gel, scrunch. | none |
| Overnight | Sleep | Loose top knot with a soft scrunchie. Satin pillowcase. | none |

### Troubleshooting

| Problem | Fix |
| --- | --- |
| Ends still frizz | More gel on wetter hair, hands off until dry. Still rough: trim. |
| Limp, mushy, stretchy | Skip the mask for a week. |
| Brittle, straw-like | Leave the mask on longer. More leave-in on the ends. |
| Still crunchy | Not fully dry, or too much gel. Add oil, use less gel. |
| Flat or greasy roots | Keep leave-in and oil below the ears. Diffuse roots first. |
| Buildup | Shampoo twice in a row, then back to the routine. |
| Flakes return | Nizoral twice a week. No change: dermatologist. |

## 3. Makeup data shapes

These shapes are sound. The values in the prototype are not; see section 4.

### Inventory item (`ps:inv`)

```js
{ id: "i1", brand: "…", product: "…", type: "Foundation", shade: "…", hex: "#d9b08c", notes: "…", photo: "" }
```

- `hex` is the swatch override. Empty means automatic, which today is a neutral default. The real build can derive a color from a known shade if it has shade data.
- `photo` is empty, an `https` URL, or a reference to a stored image.
- `type` is free text. Types map to a filter group; unknown types fall under Base in the prototype, which is a shortcut. Give new types a way to pick a group or show them under All only.

Type to group:

| Group | Types |
| --- | --- |
| Base | Primer, Foundation, Concealer, Powder |
| Cheeks | Contour, Blush, Highlighter, Bronzer |
| Eyes | Eyeshadow, Mascara, Brow |
| Lips | Lipstick |

### Routine (`ps:rts`)

```js
{ id: "r1", name: "Everyday face", steps: [
  { t: "Contour", d: "Cheek hollows and jaw.", prod: "i3", secs: 90, zone: "contour", tech: "sweep" }
] }
```

- `prod` is an inventory id or empty. If the product is deleted, the step keeps running and shows no linked product.
- `secs` moves in steps of 15, from 15 to 1800.
- `zone` is one of `none`, `base`, `concealer`, `contour`, `blush`, `highlight`, `lips`.
- `tech` is one of `bounce`, `dab`, `sweep`, `line`.

Use clearer field names in the real build (`title`, `note`, `productId`, `seconds`). The short names are a prototype habit.

### Suggestion sources

- Brands: a built-in list, plus `ps:xb`.
- Products: the chosen brand's catalog, plus products already in the inventory under that brand.
- Shades: shades already in the inventory for the same brand and product.
- Types: the twelve built-in types, plus `ps:xt`.

## 4. Placeholder content: do not ship as fact

Brianna has a product document and a face picture with a tracing. Neither was available when the prototype was made, and she told the designer to use placeholders and not to research. Everything below was written from memory to make the prototype look populated. None of it was checked against a brand's site.

| Content | Status |
| --- | --- |
| The six inventory items, including shades, swatch colors, and usage notes | Invented. Replace with the items in Brianna's product document. |
| The brand list (about 45 names) | From memory. Unverified and far from complete. |
| The per-brand product catalogs (seven brands) | From memory. Product names may be wrong or discontinued. The Haus Labs names in particular need checking. |
| "Everyday face" routine: steps, order, notes, techniques, zones | Invented. Replace with the routines in Brianna's document. |
| Step timers (60, 120, 90, 90, 45, 45, 30 seconds) | Arbitrary. |
| "Full glam" | An empty routine, there to show the empty state. |
| Face map | A generic oval. Replace with Brianna's face picture and tracing. |
| Technique captions for makeup | Generic. |
| `prototype/icon.svg`, `manifest.webmanifest` | Examples only. |

What Brianna's original brief asks of the real build, which the design phase did not do:

- Create inventory cards from the products listed in her document.
- Make the brand list as comprehensive as you can find, and keep it open to new brands.
- Make product and shade suggestions follow the brand: choosing a brand suggests that brand's products, with shade options from research or from other cards.
- Create launch routines from the routines and product notes in her document, with their products already linked to the steps.
- For the routines you create, look up and research timing so the timers come preset.

So research is expected during the build, with her go-ahead, and anything you look up should be checked against the brand's own site and noted as checked. Until then, keep the placeholder notice on the Makeup tab.
