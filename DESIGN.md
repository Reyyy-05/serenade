# Design Direction: Serenade Food & Beverage (Banda Neira)

## Reverse Engineering Analysis (REA) of `kvartobrenovac.rs`
- **Reference:** `https://www.kvartobrenovac.rs/` (`KVART - Kafic u Obrenovcu`)
- **Adopted Visual System:**
  - Dark-roast editorial palette (`#0D0907` espresso ground, `#16100C` roast surface, `#241710` bean card surface, `#EADCC7` crema ink, `#F6EFE5` milk highlight, `#D89A5B` caramel accent).
  - Typographic triad: `Archivo` (expanded bold uppercase display, tight `-0.045em` tracking), `Instrument Serif` (italic `<em>` accent inside display headlines and menu notes), and `JetBrains Mono` (tabular WIT clock, coordinates, section numbers, prices).
  - **Signature Hero 3D Centerpiece:** Full-bleed `SERENADE` wordmark layered directly behind the extracted transparent 3D coffee cup (`assets/serenade-cup-3d.webp`, 680x965, ~79 KB) with radial ember glow behind it and subtle pointer/scroll parallax (disabled under `prefers-reduced-motion: reduce`).
  - **Single-Language Editorial Clarity:** Full English copy throughout (`lang="en"`), matching the single-language discipline of the reference while remaining clear for international travelers visiting Banda Neira.
  - Section cadence: fixed 3-column minimal `.nav` with live `Asia/Jayapura` WIT clock -> Hero 3D cup stage -> `(01)` Manifesto + walking distance landmark table -> alternating sans/serif marquee with Pause/Play button -> `(02)` 4-chapter evening progression (`17h / 19h / 21h / 22h`) -> `(03)` interactive 13-item menu (`Coffee`, `Nutmeg & Tea`, `Bistro & Bites`) with crema curtain-fill hover and circular SVG stamp -> `(04)` Community & `@official.serenade` -> `(05)` Traveler FAQ -> `(06)` Visit & Reservations with circular magnetic caramel CTA + WhatsApp inquiry drafter -> monumental footer wordmark.
- **Accessibility & Performance Adaptations:**
  - Native OS `cursor: pointer` preserved (`cursor: none` intentionally omitted).
  - Scroll-jacking replaced with accessible ARIA chapter tabs, keyboard arrows, and Prev/Next controls.
  - Explicit Pause/Play button on marquee for motion > 5s compliance and `prefers-reduced-motion: reduce`.
  - Pure static HTML/CSS/JS with zero npm runtime dependencies and non-blocking Google Fonts loading.

## Verified Serenade Banda Neira Facts
- **Name:** Serenade Food & Beverage (`Serenade by Signature Banda Naira`, `@official.serenade`).
- **Address:** RT.02, Dwi Warna, Kec. Banda, Maluku 97593 (`4°31'S 129°54'E`, 5 - 10 min walk from Banda Neira Harbor & Fort Belgica).
- **Hours:** Daily `17:00 - 23:00 WIT`, kitchen last order `22:00 WIT`.
- **Reputation & Details:** Women-owned, `4.4 / 5` on Google Maps (`37 reviews`), English-speaking staff, free parking, dine-in & Instagram DM delivery.
- **Menu (~IDR 20,000 - 25,000):** Caffe Latte (IDR 20,000), Butterscotch Coffee, Kopi Neira, Espresso & Black Coffee (IDR 20,000), Nutmeg Creamy, Nutmeg Float, Matcha, Cinnamon Tea, Spaghetti Aglio e Olio (Prawns, IDR 25,000), Tuna Fried Rice (Nasi Goreng Tuna, IDR 25,000), Chicken Sambal Matah (IDR 25,000), Spicy Sambal Fried Chicken (IDR 25,000), Cheese Ball Croquettes (Kroket Bola Keju).

## Dials
- **ENERGY 3** / **RHYTHM 3** / **MOTION 2**

## Verified Contrast Ratios (`contrast-check.py`)
- `#EADCC7` on `#0D0907`: `14.69:1` (AAA)
- `#F6EFE5` on `#0D0907`: `17.37:1` (AAA)
- `#C3B29B` on `#0D0907`: `9.59:1` (AAA)
- `#D89A5B` on `#0D0907`: `8.21:1` (AAA)
- `#EADCC7` on `#16100C`: `13.97:1` (AAA)
- `#EADCC7` on `#241710`: `12.91:1` (AAA)
- `#0D0907` on `#EADCC7`: `14.69:1` (AAA)
- `#0D0907` on `#D89A5B`: `8.21:1` (AAA)
- `#FFD1C7` on `#3D140E`: `11.65:1` (AAA)
- Control borders `#8E7D6C` on `#0D0907` (`5.00:1`), `#16100C` (`4.76:1`), `#241710` (`4.40:1`), `#261910` (`4.31:1`) all exceed WCAG 1.4.11 (`3.0:1`).

## Design Reasons
- Dark-roast default reflects Serenade's real evening-only operating window (`17:00 - 23:00 WIT`) and preserves KVART's warm low-glare atmosphere.
- Transparent 3D cup WebP (`assets/serenade-cup-3d.webp`, ~79 KB) delivers KVART's floating centerpiece feel without heavy WebGL runtime overhead or slow LCP.
- English-only single-language editorial copy mirrors the reference's minimal navigation bar while serving international travelers and English-speaking staff directly.
