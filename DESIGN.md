# Design Direction: Serenade Food & Beverage (Banda Neira)

Design Read: Reading this as: Editorial evening espresso and bistro discovery website for domestic and international travelers searching Banda Neira (`@official.serenade`), adapted through REA from the dark-roast typographic choreography of KVART Obrenovac (`kvartobrenovac.rs`), dial ENERGY 3 / RHYTHM 3 / MOTION 2.

Source note: Verified facts from the official `@official.serenade` Instagram profile (`Serenade by Signature Banda Naira`, open daily `17.00 - 23.00 WIT`, close order `22.00 WIT`, WhatsApp `+62 821-9968-7709` / `0821-8993-707`, Google Maps pin `maps.app.goo.gl/oyog4bDFib3JzWfm7`), Banda Neira geographic coordinates (`4°31'S 129°54'E`), and public Banda Neira traveler logs.

## Reference Analysis (REA: `kvartobrenovac.rs` -> Serenade Banda Neira)

1. **Fixed Minimalist Editorial Header (`.nav`):** Adopts KVART's 3-column fixed navigation bar: left wordmark (`SERENADE`), center live local time (`Banda Neira HH:MM WIT` with live open/closed state indicator), and right roll-hover navigation links (`Manifesto`, `Malam`, `Menu`, `FAQ`) plus `ID / EN` switcher, pill CTA (`Singgah`), and accessible mobile drawer (`Menu`).
2. **Full-Canvas Dark-Roast Hero (`#beranda`):** Adopts KVART's atmospheric ember focal backdrop, top 3-part metadata rail (`(Kafe & Bistro)`, `Banda Neira · 17.00 - 23.00 WIT`, `4°31'S 129°54'E`), monumental full-width `SERENADE` display typography, bespoke Banda dusk editorial artwork plate (`assets/banda-dusk-illustration.svg` with `fetchpriority="high"`), and bottom 3-column statement rail with specific traveler CTAs.
3. **Section (01) Manifesto & Island Proximity (`#cerita`):** Adopts KVART's `(01) / Manifesto` hairline header and bold uppercase statement punctuated by warm caramel italic serif words (`<em>`), paired with the Banda Neira walking-distance landmark ledger (Pelabuhan, Benteng Belgica & Nassau, Istana Mini, Rumah Pengasingan Bung Hatta).
4. **Kinetic Typography Ticker (`.marquee`):** Adopts KVART's giant alternating Archivo uppercase and Instrument Serif italic caramel marquee showcasing Serenade's real menu and identity, enhanced with an explicit Pause/Play button (`R-39`) and `prefers-reduced-motion: reduce` stop.
5. **Section (02) Malam di Serenade (`#malam`):** Adapts KVART's `#dan` 4-chapter time progression into Banda Neira's 4 real evening phases (`17` Senja Pelabuhan, `19` Makan Malam Bistro, `21` Kopi & Obrolan Malam, `22` Close Order Dapur) with oversized outlined tabular hour numerals, distinct dusk mood surfaces, progress bar, and keyboard/tap chapter controls without scroll-jacking.
6. **Section (03) Curtain-Hover Menu Board (`#menu`):** Adopts KVART's `#meni` architecture: monumental display title, rounded pill category tabs with superscript item counts, accessible search filter with empty state and reset button, dotted-leader rows with crema curtain fill (`::before` vertical sweep) and directional text glide on hover/focus, plus an editorial circular stamp in the aside column.
7. **Section (04) Island Gathering Statement & `@official.serenade` Gallery (`#instagram`):** Adapts KVART's `#zajednica` monumental statement paired with 3 honest editorial photo slots (`[SLOT FOTO ASLI 01..03]`) linking directly to `@official.serenade`.
8. **Section (05) Traveler FAQ (`#faq`):** Hairline editorial accordion preserving Banda Neira entity disambiguation and `FAQPage` JSON-LD for Google search visibility.
9. **Section (06) Singgah & Inquiry (`#lokasi` / `#kunjungan`) and Monumental Footer (`.footer`):** Adopts KVART's `#svrati` monumental heading, circular caramel CTA (`Buka Maps` with 45-degree arrow cue on hover), 3-column hairline visit details, interactive WhatsApp/DM inquiry composer with full validation/loading/result states, and full-bleed `SERENADE` footer wordmark.

## Color System (3 Core + 1 Deliberate Accent, WCAG AA Verified)

- **Core 1: Volcanic Espresso (`#0D0907`), Roast (`#16100C`), & Bean (`#241710`):** Authentic dark-roast default justified by Serenade's evening operating hours (`17.00 - 23.00 WIT`) and Banda Neira's volcanic basalt setting (`R-21`).
- **Core 2: Warm Crema (`#EADCC7`) & Milk Highlight (`#F6EFE5`):** High-contrast editorial display and body ink (`14.69:1` on Espresso).
- **Core 3: Muted Roast Ink (`#C3B29B`) & Structural Border (`#8E7D6C`):** Secondary metadata ink and >= 4.3:1 non-text control borders.
- **Deliberate Accent: Nutmeg Caramel (`#D89A5B`):** Reserved for italic serif accents (`<em>`), active focus indicators, and the signature circular Visit CTA.

Verified contrast ratios (`antislop-human/contrast-check.py`):
- `#EADCC7` on `#0D0907`: `14.69:1` (PASS AAA)
- `#F6EFE5` on `#0D0907`: `17.37:1` (PASS AAA)
- `#C3B29B` on `#0D0907`: `9.59:1` (PASS AAA)
- `#D89A5B` on `#0D0907`: `8.21:1` (PASS AAA)
- `#EADCC7` on `#16100C`: `13.97:1` (PASS AAA)
- `#EADCC7` on `#241710`: `12.91:1` (PASS AAA)
- `#0D0907` on `#EADCC7` (active tabs & curtain-hover rows): `14.69:1` (PASS AAA)
- `#0D0907` on `#D89A5B` (circular Visit CTA): `8.21:1` (PASS AAA)
- `#FFD1C7` on `#3D140E` (form error banner): `11.65:1` (PASS AAA)
- `#8E7D6C` on `#0D0907` / `#16100C` / `#261910` (control borders): `5.00:1` / `4.76:1` / `4.31:1` (PASS WCAG 1.4.11 >= 3.0:1)
- `#EADCC7` on evening chapter panels `#1E140E` / `#261910` / `#141D21` / `#110C09`: `13.40:1` / `12.66:1` / `12.68:1` / `14.40:1` (PASS AAA)

## Typography & Purpose-Gate Decisions (`R-31`)

- **Display (`--font-display`):** `'Archivo', 'Helvetica Neue', Arial, sans-serif` (bold condensed-to-expanded uppercase editorial presence matching KVART's poster-like headlines, loaded non-blocking with clean fallback).
- **Editorial Italic (`--font-serif`):** `'Instrument Serif', Georgia, 'Times New Roman', serif` (creates warm bistro contrast inside uppercase statements and menu notes).
- **Technical Mono (`--font-mono`):** `'JetBrains Mono', ui-monospace, 'SFMono-Regular', Menlo, monospace` (tabular numerals for live WIT clock, island coordinates, section indices, and menu prices).
- **Why dark-roast default:** Serenade opens exclusively from 17.00 to 23.00 WIT as Banda Neira's evening espresso and bistro refuge.
- **Why radial ember gradient only in hero & footer:** Establishes atmospheric depth at entry and exit without washing over reading sections (`R-01`).
- **Why native pointer cursor instead of custom hidden cursor:** Preserves native OS affordance and accessibility (`R-39`) while retaining KVART's magnetic button hover and curtain-sweep feedback.
- **Why explicit marquee pause & chapter tabs:** Ensures every kinetic interaction is operable by keyboard, comfortable on mobile, and compliant with WCAG 2.2 (`R-03`, `R-19`, `R-32`, `R-39`).
