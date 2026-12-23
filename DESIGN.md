## Overview

phorage runs on **Lavender Mist** — a cool, low-chroma "summer mute" design system built on the [shadcn/ui](https://github.com/shadcn-ui/ui) token architecture. The structure is shadcn's: semantic role tokens (`--background`, `--primary`, `--muted`, `--destructive`, `--ring`, …), a single `--radius` that derives the whole corner ramp, an `@theme inline` bridge into Tailwind v4 utilities, and component recipes that live in `@layer components` so markup utilities always win.

The palette is five greyed, softened colours: a blue-slate primary, a lighter slate for hover and focus, a pale lavender accent, a lavender-grey band, and a dusty rose-red for errors. Every neutral leans cool and slightly violet, so the page sits quietly behind the photographs, which carry most of the saturation. Pages alternate a near-white canvas, lavender-grey chapter bands, and one deep-slate closing band.

**Token names are historical.** The palette was "Forest Editorial" (greens and cream) until December 2026. The variable names (`--forest`, `--fern`, `--moss`, `--cream`, `--brick`, and the `palette.ts` keys) were kept so markup did not churn; read them as roles — primary, hover, accent, band, error — not as colours.

**Key Characteristics:**
- Cool near-white canvas (`#f8f8fa`) as the default surface — never pure white, never warm cream.
- Lavender-grey bands mark chapter breaks; a single deep-slate band closes the page.
- Blue-slate pill CTAs, not near-black — the brand colour does the primary action.
- Pale lavender is the accent-of-record: active nav underline, section eyebrow tick, hero underlay.
- Monumental display type with tight tracking, over restrained 14–17px body copy.
- Flat, bordered cards (`shadow-xs`, 1px cool border) that lift on hover — no heavy drop shadows.
- A whisper of SVG paper grain on large flat bands.

## Colors

### Brand Palette

The five source colours. Everything else is derived from them.

| Token | Value | Role |
|---|---|---|
| `--forest` | `#4a5a78` | Primary (blue slate) — actions, brand ink, active states, chart series 1 |
| `--fern` | `#6b7d9e` | Primary hover, focus ring (`--ring`), chart series 2 |
| `--moss` | `#b4afd4` | Lavender accent — markers, underlines, highlights on dark |
| `--cream` | `#ecebf2` | Lavender-grey secondary surface, section bands, image matting |
| `--brick` | `#a9505f` | Dusty rose-red — destructive, error, editorial taxonomy, caveat callouts |

### Tonal Extensions

- `--forest-deep` (`#333f58`): Deep product / CTA bands.
- `--forest-black` (`#1f2433`): Footer and the deepest editorial surface; also the iOS toolbar colour when the footer is in view.
- `--moss-wash` (`#eeecf6`): Palest lavender section wash and verified-evidence chips.
- `--cream-deep` (`#dedce8`): Pressed band colour, border-on-band.
- `--brick-soft` (`#dcb0b8`): Error chip borders.
- `--brick-light` (`#d27a88`): Error colour lifted for legibility on dark surfaces.

### Semantic Roles (shadcn)

| Token | Light | Dark (`.dark`) |
|---|---|---|
| `--background` | `#f8f8fa` | `#1f2433` |
| `--foreground` | `#22252f` | `#eceef4` |
| `--card` / `--popover` | `#ffffff` | `#262c3d` |
| `--primary` | `--forest` | `--moss` |
| `--primary-foreground` | `#f6f6fa` | `#1f2433` |
| `--secondary` | `--cream` | `#2c3346` |
| `--secondary-foreground` | `#3a4660` | `#e4e6ef` |
| `--muted` | `#efeff3` | `#2a3042` |
| `--muted-foreground` | `#5f6373` | `#9ca2b5` |
| `--accent` | `--forest` | `--moss` |
| `--destructive` | `--brick` | `#d27a88` |
| `--border` | `#dedde6` | `#343b50` |
| `--input` | `#d6d5df` | `#3d4459` |
| `--field-edge` | `#8a8a9c` | `#767e96` |
| `--ring` | `--fern` | `--moss` |

**Documented deviation from stock shadcn:** `--accent` is the brand slate rather than a pale hover wash. `text-accent` reads as "brand" throughout this app. Hover surfaces use `--muted` or `--secondary` instead.

### Legacy Aliases

The codebase already speaks a set of older names; they are re-pointed at the palette rather than churned out of the markup. Prefer the semantic roles above in new code.

`--canvas` → background · `--surface` (`#f1f0f5`) → cool section · `--surface-muted` → muted · `--surface-dark` → forest-black · `--stone` → cream · `--green-wash` / `--blue-wash` → moss-wash · `--hairline` / `--border-light` / `--card-border` → border · `--ink` → foreground · `--ink-body` (`#2c303c`) → body copy · `--slate` (`#535868`) → secondary body copy · `--accent-light` → fern · `--green-deep` → forest-deep · `--navy` → forest-black.

### Data Visualization

`--chart-1` … `--chart-5` run slate → light slate → lavender → rose-red → `#8a7d92` (mauve grey). `src/lib/palette.ts` mirrors the palette as literal hex for the places that cannot read a CSS variable: Recharts `stroke`/`fill` props, inline SVG charts, and the Satori-rendered OG image. Keep the two in sync. Lab chart literals live in `src/components/quant/theme.ts` and mirror the same tokens.

Directional colour in editorial contexts uses `trend.up` = moss and `trend.down` = `#d27a88`. Categorical market chips deliberately avoid those two so a chip never reads as a P&L signal. (`/lab` no longer uses these — it carries its own reserved status palette, which keeps a semantic green for "good" and red for "critical": status colours are not brand colours.)

### Contrast Notes

- Lavender (`#b4afd4`) never carries text on a light surface — it is a highlight, an underlay, or dark-surface text only (7.4:1 on `--forest-black`).
- `--muted-foreground` clears 5.6:1 on the canvas and 5.0:1 on the band (`--stone`), so 12px uppercase eyebrows stay legible on both. `text-slate` (6.0:1 on the band) remains the stronger option.
- The light-slate focus ring is 3.9:1 on the canvas and 3.5:1 on the band. `.surface-cream` and `.band-cream` still re-point `--ring` to the primary inside them for extra margin.
- Field edges (`.field-input`, selects) use `--field-edge`, not `--input`: 3.2:1 on canvas, 3.4:1 on white, so an empty field still reads as a field (WCAG 1.4.11). `--input` stays the soft decorative line.
- Primary (6.6:1) and error (5.0:1) both clear 4.5:1 on the canvas and are safe for body-size links.

## Typography

### Font Family

- **Display**: `Fraunces` — an old-style serif with a little optical wonk. **Latin only**, and therefore used only for headings that are Latin only (the wordmark, the hero line, album names like "Japan", years).
- **Display, Korean**: a heading that holds any Hangul is set entirely in IBM Plex (`.font-display-ko`) — Latin, digits and punctuation included. Under Fraunces such a heading set "5개의 앨범, 299장의 사진" with serif digits beside sans Hangul: two faces meeting mid-line. `displayFace(text)` (`lib/typography.ts`) picks the class for text that comes from the database; fixed Korean copy writes `font-display-ko` directly.
- **Body/UI**: `IBM Plex Sans`, with `IBM Plex Sans KR` resolving every Hangul glyph.
- **Technical labels**: `IBM Plex Mono`.
- **Japanese** (kanji/kana in album captions): system faces only — Hiragino Sans / Hiragino Kaku Gothic ProN / Yu Gothic / Noto Sans JP / Noto Sans CJK JP, listed as `--font-japanese` after the Korean face and emoji in the body and display stacks; no webfont is downloaded.

`font-serif` in markup means "the display voice", not a CSS generic — it resolves to `--font-display-stack`.

**Korean is served by exactly one webfont family, deliberately.** Google's Korean faces ship ~2,500 glyphs across ~94 unicode-range subsets, so a second Korean family would roughly double both the @font-face count and the bytes a Korean page pulls. Plex Sans KR therefore does both display and body duty, and Fraunces stays Latin-only so it never pulls a Korean download.

**That family is loaded with `preload: false`, and it is the single largest performance decision on the site.** Three weights of Plex Sans KR emit 282 `@font-face` rules, and `next/font` preloads all of them — `subsets: ['latin']` does not narrow it. A `<link rel=preload>` is unconditional, so it defeats the very unicode-range mechanism that keeps a Korean page from downloading all of Korean: every route was shipping 187 preload tags and ~1.8 MB of woff2, about three quarters of its total weight, with the tags alone adding ~48 KB to the HTML. With preloading off the browser fetches only the subsets the page's glyphs land in — 12–44 files, 157–393 KB by route — and `display: swap` keeps the fallback painting meanwhile. Measured on the home page: 2.4 MB → 0.85 MB, 241 requests → 62.

**400 / 500 / 600 are loaded, for every family — and 600 is the ceiling.** Ask for `font-bold` (700) or heavier and there is no face to match, so the browser synthesises one: smeared strokes, worst on Hangul and on the 9–12px mono labels where it shows most. Those classes therefore appear nowhere in the app.

Mono carries 600 even though the weight budget is otherwise tight. Measured cost: +32 KB on disk across five unicode-range subsets, of which a page downloads only `latin` — against what a Korean weight would add (see the preload note above). It earns that by carrying every emphasised mono label: table headers, status chips, stat values.

**The portfolio surface opts out of the display voice entirely** (`.portfolio-ui` maps `font-serif` to the body stack). Fraunces beside Plex Sans KR works everywhere the two alternate by *section* — but the portfolio mixes them inside a line, because the Korean edition keeps project titles in English ("Korean Air Financial Analysis" a line below 재무비율) and evidence labels run "DCF · APV · 멀티플". At that distance a Latin serif against Hangul reads as two typefaces that met by accident, so that surface sets everything in IBM Plex — one superfamily, Latin and Hangul drawn to a shared skeleton, at no extra webfont cost.

### Hierarchy

| Role | Font | Size | Weight | Line Height | Tracking |
|---|---|---:|---:|---:|---:|
| Hero Display (home only) | Display | `clamp(1.9rem, 7cqw, 4.25rem)` | 500 | 1.05 | tight |
| Page Title (`h1` elsewhere) | Display / Display KR | 30 → 36 → 48px (`text-3xl sm:text-4xl md:text-5xl`) | 500 | 1.10 | tight / -0.02em |
| Product / Photo Title | Display / Display KR | 30 → 36px (`text-3xl md:text-4xl`) | 500 | 1.15 | tight |
| Section Heading | Display / Display KR | 30 → 36px | 500 | 1.15 | tight |
| Card Heading | Display / Display KR | 20–24px | 500 | 1.25 | tight |
| Body Large | Body | 17–18px | 400 | 1.65 | 0 |
| Body | Body | 15–16px | 400 | 1.6 | 0 |
| Price | Body, tabular | 15px on cards, 18px on the product page | 500 | — | 0 |
| Button | Body | 14px | 500 | 1 | -0.01em |
| Caption (photo title under a tile, footer) | Body | 14px | 400–500 | 1.5 | 0 |
| Korean label (`.label-ko`) | Body | 13px | 500 | 1.5 | 0.02em |
| Eyebrow (`.eyebrow`) | Mono | 12px | 500 | 1.4 | 0.16em, uppercase |

Nothing public sits under 12px. Photo meta captions ("서울 · 2026", "NEWYORK · 2025") are always `.label-ko`, whatever the language, so neighbouring tiles read the same. An `.eyebrow` whose text may be Korean (a product category, a note tag) takes `labelFace(text)`.

### Principles

- One oversized headline on the home page; every other page opens with a 48px title, and everything after it settles into 15–18px copy.
- Uppercase mono eyebrows open sections. Use `.eyebrow-marked` to prefix one with a slate→lavender tick.
- Avoid heavy bold — and note it is not merely a preference: 700 is not loaded (see § Font Family). Size, surface contrast, and spacing carry the hierarchy.

### Line Breaking

Korean is the primary language of this site, so the wrapping rules are set once on `body` and inherited, not sprinkled per element:

| Property | Value | Why |
|---|---|---|
| `word-break` | `keep-all` | A browser's default breaks Hangul between *any two syllables*, so "포트폴리오" splits as "포트폴 / 리오". `keep-all` moves every break onto a space — how Korean is actually typeset. |
| `overflow-wrap` | `break-word` | The escape hatch: a long unbroken token (URL, 이메일, spaceless 문장) wraps instead of overflowing its box. |
| `text-wrap` | `balance` on `h1`–`h4`, `pretty` on `p`/`li`/`figcaption` | Headlines get even line lengths instead of one orphan word; body copy only guards its last line. Both are `@layer base` + `:where()`, so any `text-*` utility overrides them. |

Two things CSS cannot decide, so the markup does:

- **Glue a separator to the word before it.** Put U+00A0 (`&nbsp;`) *before* a `·` separator and a normal space after it, so a line can never open with a dangling `·`. Same for prices (`₩&nbsp;12,000`) — the currency mark never strands itself at a line end.
- **`<br>` is for a break you want at *every* width.** A hard break inside admin-editable or translated copy turns into a three-line rag as soon as the string changes; reach for `text-balance` and a `max-w-[Nch]` cap instead.

`break-keep` in markup is therefore redundant — harmless where it already exists, unnecessary in new code.

## Layout

### Spacing System

8px base. Sections breathe at `py-16 md:py-28`; page gutters run `px-5 sm:px-6 md:px-10`. Content containers cap at `max-w-[1400px]` for grids and `max-w-3xl` for prose.

### Grid & Container

- Nav is a three-zone flex: wordmark centre, links right, and an empty left zone that still reserves width so the centring holds (hamburger below `lg`). Labels, wordmark, and gaps are fluid — 11→14px between 1024 and ~1600, because five labels plus the wordmark only just fit at `lg` and look undersized on a wide monitor.
- **Home is the site's entrance**, not a feed. It holds one hung photograph, the title (the admin `hero_title`), the archive's year span, and the album list (title and years). On `lg` the empty left column under the hero shows the cover of the album under the pointer or focus, hung at its own ratio and cross-faded. Below `lg` each row carries a small cover instead. There is no subtitle, CTA, photo strip, count, "recent/new/on this day" section, eyebrow or pill button. The nav covers Archive and Shop.
- **The home photo can follow the clock.** With the admin setting `hero_mode = hour`, the home hangs a photo taken at the current Seoul hour (or within ±3h; long side ≥1200px), changing hourly. Under it sits a quiet label (`강릉 · 22:05`), and the photo links to its page. Otherwise it shows the picked `hero_image`.
- **`/archive` hangs one cover per album.** Each cover is hung at its own ratio (≤72svh), with a centred caption under it (title, `2017 – 2026 · 45장`). The bottom of `/archive` links to 타임라인 in plain text. `/archive/all` (year, place, camera, map search) still exists but is not linked from there: photographs are browsed album by album, and only the camera name on a photo page leads to it.
- **Album pages fill the width with rows.** `photoRows()` groups photos in their own order; within a `.photo-row` each takes width in proportion to its ratio, so heights match and nothing is cropped. The target ratio sum changes from row to row, so a row of two or three large prints is followed by a row of small ones. Rows sit 44px apart (32px on phones) and never exceed 82svh. On phones a landscape takes the full width and portraits usually pair up. Don't open up wide empty gaps between photos.
- Copy on these surfaces is labels, not sentences. Don't name the metaphor: no "전시", no "전시실", no "점", no "아트숍".
- Card grids run 4 columns at `lg`, 2 at `sm`, 1 below.
- `/archive/all`, the timeline and Shop use CSS multi-column masonry with `break-inside-avoid`.

### Rhythm

Pages alternate surfaces rather than stacking cards on one background: paper canvas → cream band → paper canvas → forest band → forest-black footer. The tonal shift is what separates chapters; rules and borders are secondary.

## Elevation & Depth

Mostly flat. Depth comes from surface alternation, cool borders, and hover lift.

| Level | Treatment | Use |
|---|---|---|
| Flat | No shadow, canvas or band fill | Hero copy, prose, list surfaces |
| Bordered | 1px `--border` + `shadow-xs` | Cards, inputs, outline buttons |
| Hover lift | `translateY(-2px to -4px)` + tinted forest shadow | Interactive cards, pill CTAs |
| Media | Cream matting around a rounded image | Product and album cards |
| Hung print | Square corners, `.shadow-hung` contact shadow, no scrim or overlaid text | Home entrance photo, `/archive` album covers, album page, photo page |
| Band | Cream, moss-wash, forest-deep, or forest-black full-bleed | Chapter breaks, CTAs, footer |

## Shapes

### Radius Scale

Derived from a single `--radius: 1rem`, following shadcn's ramp formula.

| Token | Multiplier | Value | Role |
|---|---|---:|---|
| `--radius-xs` | ×0.4 | 6px | Micro elements |
| `--radius-sm` | ×0.6 | 10px | Chips, small controls, skip link |
| `--radius-md` | ×0.8 | 13px | Inputs, small media |
| `--radius-lg` | ×1.0 | 16px | Cards, album and product media |
| `--radius-xl` | ×1.4 | 22px | Large media frames |
| `--radius-2xl` | ×1.8 | 29px | Full-bleed CTA panels |
| `--radius-pill` | — | 9999px | All buttons, chips, badges |

Buttons and chips are true pills — the one place the system diverges from shadcn's `rounded-md` controls, because the organic voice wants soft ends.

### Image Treatment

Images sit as rounded cards, not background fills. The exception is every photograph shown as a photograph (home entrance, `/archive`, album, photo page, timeline, lightbox): square corners, its caption below it, never laid over it. Album covers carry a slate-black scrim (not neutral black) so overlaid text keeps the palette's tint.

**Nothing on this site is cropped to fit a frame — the frame accommodates the photograph.** `cloudinary()` deliberately offers no `c_fill`; it only resizes.

The home hero is where that rule has to work hardest, because the image is admin-configurable and arrives in any orientation. **The frame is built from the photograph's proportions**, not the reverse:

1. `cloudinaryAspect()` reads the delivered width÷height on the server — `fl_getinfo` chained *after* the delivery transform, so the number already accounts for EXIF rotation and `c_limit`. Cached for a day; falls back to `DEFAULT_ASPECT` (3:2) for a non-Cloudinary URL.
2. The frame takes that ratio (`aspect-ratio`) and caps its width at `min(1400px, ratio × 76vh)`.

Box and picture being the same shape removes both failure modes at once: nothing is cropped, and there is no leftover strip to fill with matting, blur, or anything else. A portrait photo narrows the frame into a centred column rather than being cropped or letterboxed; the canvas around it is page, not filler. Passing the ratio in the HTML also reserves the box before the image loads, so the hero contributes no layout shift.

Copy is laid over the lower band from `md` up — cream and moss on `.scrim-hero`, with the moss CTA pill of the closing forest band — and sits *below* the photo in ink on canvas at phone widths, where a landscape shot is far too short to carry it. Hero type scales in `cqw` off a `@container` on the frame, so it fits a narrow portrait frame and a wide panorama alike. The admin hero preview renders the photo at its own ratio too, so what is previewed is what ships.

## Components

All recipes live in `src/app/globals.css` inside `@layer components`. Tailwind v4 orders `theme, base, components, utilities`, so any utility in the markup (`bg-moss`, `text-[11px]`) still overrides the recipe. Never write these unlayered — unlayered rules beat utilities and make the class un-tunable.

### **`.btn-primary`**

Forest pill, cream label, `shadow-xs`. Hovers to fern with a 1px lift and a forest-tinted shadow. The single highest-priority action on a light surface. On a dark band, override with `bg-moss text-forest-black`.

### **`.btn-secondary`**

Lavender-grey pill with deep-slate label. The companion action that still needs a filled surface.

### **`.btn-outline`**

White pill, 1px cool border, `shadow-xs`. Filters and taxonomy. `data-active="true"` inverts it to solid slate.

### **`.btn-ghost`** / **`.btn-destructive`**

Unfilled lowest-emphasis action; clay pill for destructive confirmations.

### **`.link-underline`** / **`.link-leaf`**

`.link-underline` is a 1px current-colour rule that fades on hover — the neutral secondary action. `.link-leaf` is the prose link: slate text over a 2px lavender underline that grows to a highlighter sweep on hover.

### **`.eyebrow`** / **`.eyebrow-marked`**

Uppercase mono section marker at 12px / 0.16em. Korean text takes `.label-ko` instead. The `-marked` variant prefixes a 20px slate→lavender gradient tick.

### **`.rule`** / **`.rule-accent`**

`.rule` is the 1px hairline. `.rule-accent` is a 2px bar fading forest → fern → moss → transparent, used to close a page header.

### **`.card-hair`** / **`.card-cream`**

`.card-hair` is the shadcn card: white, 1px border, `shadow-xs`, lifting to a slate-tinted shadow on hover. `.card-cream` is its tinted sibling for use inside white sections.

### **`.chip`** / **`.chip-leaf`** / **`.chip-brick`** / **`.badge-solid`**

Mono uppercase pills. Neutral, forest-on-moss-wash, clay editorial (with an `data-active` inverted state), and a solid forest badge for overlaying media.

### **`.field-label`** / **`.field-input`**

shadcn field behaviour: 1px `--field-edge` border, `--radius-md`, and a 3px `--ring/40` focus halo. `aria-invalid="true"` swaps border and halo to clay.

### **`.band-cream`** / **`.band-wash`** / **`.band-dark`** / **`.band-navy`**

Full-width section fills: lavender grey, palest lavender, deep slate, slate black.

### **`.scrim-hero`**

Forest-black gradient ramp — 92% alpha at the baseline, clear by the top quarter — laid over an arbitrary photograph so overlaid copy keeps its contrast without dimming the whole picture. Pair with cream/moss text; never with ink.

### Place map (`/archive`)

An inline-SVG world map, not a tile map: `moss-wash` land with a `forest/25` hairline on a `surface` frame, a `canvas` sphere behind the world view, and no labels baked into the geography. Places are real `<button>`s laid over the SVG in screen pixels — `forest` fill, 2px `cream` stroke, area proportional to photo count, a 28px minimum hit target — so they stay tappable and keyboard-reachable at 390px. The selected place turns `forest-deep` with a `moss` ring and keeps its forest-black pill label visible; others show the label on hover/focus. Dots whose circles overlap are merged into one with an inner cream ring; pressing it zooms to a region preset or opens a small card list. Region presets are `.btn-outline` pills. The frame is 16:10 for the world and square for a region on phones (Korea and Japan are tall), 16:9 / 2:1 from `sm` / `lg`. Coordinates are one decimal (~11 km): the map says "near here", never where a photo was taken.

### Photo page (`/archive/[slug]/[id]`)

One photograph per URL — the address the lightbox's "링크 복사" and print inquiry now hand out (old `?p=` album deep links still open the lightbox). The frame follows the Image Treatment rule: its width is `min(100%, ratio × 74svh)`, so a landscape fills the 1400px container and a portrait becomes a centred column; the caption shares that width (`@container` on the `<figure>`). Below the photo: album name as `.eyebrow-marked`, the caption as a display `h1` (falls back to the place, then "무제"), `.btn-outline` "링크 복사" beside the page's single `.btn-primary` print inquiry, a `.rule-accent`, then a `<dl>` of Korean `label-ko` terms — 촬영일, 장소, 카메라 (a `.link-leaf` to `/archive?camera=…`), 설정 in mono, 컬렉션. Previous/next are `.card-hair` cards with a fixed-height thumbnail whose width comes from the ratio; ←/→ do the same.

The share card is **padded, not cropped**: Cloudinary `c_limit` to 1200×630, the signature watermark (an image overlay sized to 12% of the fitted photo's width, bottom-right — `WATERMARK` in `lib/cloudinary.ts`), then `c_pad,w_1200,h_630,b_rgb:fcfaf4,f_jpg`. The fill is the paper canvas, so a portrait reads as a print laid on the site's page rather than a band cut from the middle.

### Image placeholder

While a photo loads its frame shows a 32px blurred preview of the same picture (`w_32,q_auto:low,e_blur:400,f_auto`, ~1 KB) as a **background of the frame**, not a second `<img>`. The frame's height comes from the image's stored ratio (`aspect-ratio: auto w / h`), so there is no layout shift, and because the box is the picture's own box the preview is always exactly covered once the photo arrives — nothing to remove, no double image. Grid tiles and home strips fade the photo in over the preview (`FadeImage`, opacity only; `motion-reduce` and the global reduced-motion block make it instant). The photo page does not fade — it is the LCP element. The timeline deliberately has no previews: CSS backgrounds are not lazy, and 300 of them would all download on first paint.

### Lightbox

Solid `forest-black`, four rows: counter and controls, the photo, the caption (title and place · EXIF · print inquiry), and a filmstrip of the album with the current photo centred. The photo fits the space left between them and nothing covers it. The filmstrip and EXIF hide under 500px of height, so a phone held sideways keeps a usable photo.

### Timeline (`/archive/timeline`)

Photos by year → month from `taken_at` (read in UTC — it is the camera's wall clock), newest first; photos with only a `year` gather under "날짜 미상" at the end of that year. A sticky year index sits under the fixed nav: compact `.btn-outline` pills with counts, the year being read inverted via `data-active`, horizontally scrollable to the screen edge on phones. Month headings sit in a sticky left column from `md`. Thumbnails are small, uncropped masonry (3 → 4 → 6 columns), each linking to its photo page. Reached from a plain link at the bottom of `/archive`, not from the top nav.

### **`.texture-grain`**

Inline-SVG `feTurbulence` noise at 50% opacity, `mix-blend-mode: multiply`, painted behind content via a `z-index: -1` pseudo-element inside an isolated stacking context. No network request, CSP-safe, and suppressed in print. Use on large flat bands only — never on text-dense surfaces.

## Do's and Don'ts

### Do

- Use the paper canvas as the default; introduce cream and forest as full-width bands.
- Let forest be the primary action colour — it is the brand doing the work.
- Reserve moss for accents: markers, underlines, active states, positive metrics on dark.
- Use brick for destructive states, errors, and analytical caveats.
- Keep buttons and chips pill-shaped and cards at `--radius-lg`.
- Put new component recipes in `@layer components`.
- Mirror any new chart colour into `src/lib/palette.ts`.

### Don't

- Do not set moss as text on a light surface — it fails contrast.
- Do not reintroduce stock Tailwind palette colours (`gray-500`, `amber-300`, `emerald-400`). Everything maps to the five.
- Do not use pure white or pure black as a surface; the system has no cold neutrals.
- Do not add heavy drop shadows — depth comes from surface alternation and hover lift.
- Do not make every section card-based; unframed rows and tonal bands carry most of the structure.
- Do not let directional colours (moss up / clay down) leak into categorical chips.

## Responsive Behavior

### Breakpoints

| Name | Width | Key Changes |
|---|---:|---|
| Mobile | <640px | Single-column everything, hamburger nav, hero stacks headline over media |
| Large Mobile | 640–768px | Two-column masonry begins, wider gutters |
| Tablet | 768–1024px | Two-column card grids, portfolio grid engages 12 columns |
| Desktop | 1024–1440px | Full horizontal nav at `lg`, 3–4 column grids, split hero |
| Large Desktop | >1440px | Containers cap at 1400px; vertical intervals grow |

### Touch Targets

Pill CTAs use 12–24px padding; the shop's add-to-cart control is a 40px circle. Filter chips are larger than typical tags so dense taxonomy stays usable on touch.

### Collapsing Strategy

- Nav collapses to a hamburger dropdown below `lg`.
- Hero moves from side-by-side to stacked, media below the headline.
- Card grids step 4 → 2 → 1; masonry columns step 3 → 2 → 1.
- The portfolio hero's method sidebar drops its left border and stacks underneath.

## Iteration Guide

1. Start from the paper canvas. Reach for a band (`.band-cream`, `.band-dark`) when a section is a new chapter, not just a new block.
2. One `.btn-primary` per view; everything else is `.btn-outline` or `.link-underline`.
3. Open sections with `.eyebrow-marked`, close page headers with `.rule-accent`.
4. Use semantic role tokens (`bg-primary`, `text-muted-foreground`, `border-border`) in new markup; the legacy aliases exist for the existing surface area, not for new code.
5. When a colour cannot come from CSS (SVG props, OG images), import it from `src/lib/palette.ts` rather than hardcoding hex.

## The Lab diverges in structure, not in design

**Since 2026-12 the bot pages are not a console.** `/lab` and `/lab/bot/[id]`
render `LabView` (`.lab-view` in `lab-console.css`): one page per bot, a
dashboard rather than an editorial page. A small sans `h1` (the universe name)
with the status in words beside it; then the answer as the largest thing on the
page — the bot's time-weighted return as a figure, its index and the spread
beside it — a hairline figure row, the return chart, the holdings, and
operations folded into a `<details>`. No display type and no explanatory
sentences: the owner rejected both (a serif-italic headline and section ledes
read as decoration on a dashboard). No tracked mono caps; short Korean labels;
figures stay tabular. Chart lines are
identity (`palette.forest` for the bot, `mutedForeground` dashed for the index),
never good/bad; signed figures carry `--lab-good` / `--lab-critical`, and the
drawdown fill is `trend.down`. More bots add a switcher of `.lab-toggle` pills
above the page, not a fleet table. Everything below now describes the
owner-only `/lab/markets` console, which still uses `.lab-console`.

`/lab` is an operations console for a fleet that trades real money. Its
**structure** diverges — one continuous hairline grid instead of a deck of
bordered cards, dense tables, tabular figures, glass chrome over opaque data, a
condition stripe per row — because it is machinery read at a glance to answer
"is anything wrong", not an editorial page.

Its **design does not diverge.** Ground, panels, borders, ink, accent, radii,
type and elevation are all this system's, and are now taken *by reference*
rather than copied:

- Every `--lab-*` plane, edge and status token is `var(--…)` off the site's own
  token set. They used to be hex literals transcribed out of `globals.css` —
  a second source of truth for exactly the values that must not drift. Two
  literals remain and both are justified in place: `--lab-grid` (a chart rule
  more recessive than any border the site defines) and `--lab-ink-1`.
- **Type is the pairing, not one face.** Prose in the console runs in the body
  stack like every other page; mono is reserved for what mono is *for* —
  micro-labels (`.lab-label`), identifiers (`.lab-mono`) and figures in columns
  (`.tnum`). A whole screen set in monospace was the single loudest reason the
  page read as a different website.
- **Radii come off `--radius`.** `--radius-lg` on the outer pane, exactly like
  `.card-hair`; `--radius-pill` on status pills, exactly like `.chip`. The
  console used to sit at a flat 2px everywhere. Tables stay square, because a
  grid should read as a grid.
- **Elevation is `.card-hair`'s** hairline-plus-whisper shadow, and the section
  marker is `.eyebrow-marked`'s forest→moss gradient.
- **Spacing follows the site's rhythm.** The page frame is `px-4 sm:px-6
  md:px-10` and `py-10 md:py-16` like every other route; cells and rows sit one
  step off the tightest thing that fits. Density is for the tables, which have
  a reason for it — a stat cell does not.

It took two wrong dark versions to get there, and both are worth recording
because the mistakes are general:

1. **Series colours taken at the lowest lightness that still cleared 3:1.**
   Every check passed and the chart looked like sludge. Dark, low-chroma marks
   on a dark ground are mud; on a dark surface the data has to sit *lighter*
   than the surface, not merely be legible against it.
2. **Planes and ink copied verbatim from the `.dark` tokens.** Measured in
   OKLCH they sit at C 0.025–0.037 across h 120–158 — a whole screen inside one
   narrow green band, at the worst possible amount of colour: too much to read
   as neutral, too little to read as intent. Worse, the ink carried *more*
   chroma than the ground beneath it.

The deeper problem was structural, not tonal: **a dark console between a light
header and a light footer is not "the site in another mode", it is a hole in
the page.** `Nav` and `ThemeShell` both used to invert on `/lab`; neither does
now, and there is no `isLab` branch left in either. The console earns its
distinctness from structure — grid, monospace figures, density — which is where
a console's distinctness should come from anyway.

Then the light version had to be tuned twice more, for reasons that are the
mirror image of the dark ones:

- **Panels are not pure white, and sit slightly *darker* than the canvas.**
  White is 0% off the maximum a screen can emit; across a dense console that
  is glare, not legibility. `--surface` is 11% less light, still unmistakably
  paper, and separates better (1.07:1 against the canvas where white managed
  1.03:1) — so a panel reads as a well and its hairline confirms an edge
  instead of inventing one.
- **Ink is spaced, not maxed.** The ramp is 12.07 / 8.29 / 5.00 against the
  panel rather than a near-black 14.91 top step. Every step still clears 4.5:1
  by a wide margin, and steps 2 and 3 are simply `--ink-body` and `--slate`.
- **`-webkit-font-smoothing: antialiased` is off inside the console.** It thins
  strokes, which is right for light type on a dark ground and wrong for dark
  type on paper — it left a dense grid of figures looking frail.
- **The type stack has to be `--font-*-stack`, never the bare `--font-*`.** The
  bare variables are only the Latin faces `next/font` loads; the stacks are what
  pair each with the Korean face. Asking for `--font-mono` dropped every Hangul
  glyph in the console onto whatever monospace the OS shipped.

One brand rule survives all of it intact and is worth restating, because it is
what forced `good` off moss: **moss reads 1.89:1 on white.** It is a highlight
or an underlay on a light surface, never type and never a status mark. Forest
carries "good" instead, and moss-wash carries the row hover.

**It cannot leak.** Every rule lives in `src/app/lab/lab-console.css`, nested
under `.lab-console`; every custom property is `--lab-*` and is defined only in
that scope; and the file is imported once, in `src/app/lab/layout.tsx`, so it
lands in its own route chunk and `/portfolio` never downloads it. If you add to
that file, keep both properties — a bare selector or a `:root` token there
would reach the whole site.

Nothing there is chosen by eye. The four categorical slots, four status tokens
and three ink steps were validated against the console's own panel surface
(`--surface`, `#f7f2e3`) — lightness band, chroma floor, colour-blind
separation and ≥3:1 contrast, all passing with no warnings. The header comment
in `lab-console.css` records the numbers and what to re-run if the surface
changes. The categorical series itself lives in `components/quant/theme.ts`,
not in the CSS, because Recharts needs the values as JS strings.

## Portfolio: one presentation, two URL families

`/portfolio` and `/portfolio/submission` render the same page. The curated
reading — three defensible projects first, the rest demoted to an Explore
archive, copy written for someone screening a candidate — is now what the
public route shows.

One axis in `src/data/portfolioRouting.ts` keeps that from collapsing into a
redirect: **`PortfolioRoute`**, *which URL family a page's links stay in* —
`normal` (`/portfolio/...`, indexed) or `submission`
(`/portfolio/submission/...`, `noindex`, nav suppressed, kept valid for links
already handed out). The page components (`PortfolioOverview`,
`PortfolioCaseStudy`, `PortfolioPrintContent`) take `route` as a required prop,
so every route file states its own family.

There is no presentation axis. A `PortfolioMode` (`submission` / `normal`) used
to pick between the curated reading and an older flat list of every project in
data order; once every route passed `submission`, the flat list, its copy and
the prop were deleted. Do not bring a second presentation back as a prop — a
different reading is a different page.

What `route` changes, and nothing else:

- every internal link — cards, back, prev/next, the language switch, and the
  print link (which carries `?from=submission` so the sheet can link back);
- the closing CTA's "소개 더 보기" link, which appears on `/portfolio` and not
  on `/portfolio/submission` — a submission handout has no site to wander
  into, and a site page should link onward;
- `ProfilePage` + `Person` JSON-LD (`PortfolioJsonLd.tsx`), emitted only for
  `route === "normal"` so the noindex family never describes the same person
  at a second URL.

Korean and English are the same components. `getPortfolio(locale)`
(`src/data/portfolioAccess.ts`) is the only place that picks between the two
data files; it returns the curated `featured` / `archive` / `projects` lists and
a `getProject(slug)` lookup, renumbered identically for both languages, plus
`slugs` in data-file order for `generateStaticParams`.
`ProjectCard` takes `locale` and keeps two typographic treatments on purpose:
English uses `.eyebrow` and `.chip`, Korean spells the same labels out in sans
with tighter tracking, because mono uppercase tracking scatters Hangul.

## Known Gaps

- The `.dark` token block is defined and correct but not yet wired to a toggle. (`/lab` no longer blocks it: the console runs on the light tokens like every other route.)
- Korean webfonts are not bundled; the stacks fall back to system Korean faces.
- The portfolio print stylesheet is preserved from the previous system and has not been re-toned to the new palette beyond replacing stock greys.
