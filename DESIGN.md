# Design Direction: Serenade Food & Beverage (Banda Neira)

## Reverse Engineering Analysis (REA) of `kvartobrenovac.rs`
- **Reference:** `https://www.kvartobrenovac.rs/` (`KVART - Kafic u Obrenovcu`)
- **Adopted Scroll & Visual System (Full Choreography):**
  - **Vendored Animation & 3D Stack (`vendor/`):** `Three.js 0.170.0` + `GLTFLoader` (native ES modules), `GSAP 3.13.0`, `ScrollTrigger`, `SplitText`, and `Lenis 1.3.4` served locally with zero runtime CDN dependency and zero render-blocking scripts.
  - **Liquid-Fill Preloader (`.preloader`):** Animated wave-masked SVG fill of `SERENADE` with tabular `000%` to `100%` counter and curved bottom exit curtain (`yPercent: -100`, `expo.inOut`), syncing with `serenade:ready` when the 3D GLB mug finishes loading and bypassing cleanly under `prefers-reduced-motion: reduce`.
  - **Live 3D WebGL Mug Stage (`cup3d.js` + `assets/serenade-mug.glb`):** Converted directly from the user's Blender asset (`cute-mug-free-3d-model/source/mugsketfab.blend`, Catmull-Clark subdivided into 12,544 smooth triangles, 231 KB `.glb`). Rendered in Three.js with KVART's 5-panel PMREM studio softbox lighting, clearcoat ceramic porcelain materials, espresso latte-art surface, rising FBM GLSL steam shader, dynamic evening key-light color shifts, continuous 360-degree scroll-driven rotation (`0 -> 7*2*PI`) + Lenis scroll velocity tilt + menu-tab spin, and ceramic saucer emerging at the footer. Falls back seamlessly to `assets/serenade-cup-3d.webp` if WebGL is unavailable.
  - **Monumental Hero (`100svh`):** Centered `SERENADE` letters staggered from center on intro, top/bottom editorial rails, radial ember glow, and scrubbed parallax fade on scroll out.
  - **Manifesto (`(01)`):** SplitText word-by-word opacity scrub (`0.14 -> 1`) paired with verified Banda Neira walking distances.
  - **Kinetic Marquee:** Alternating `Archivo` / `Instrument Serif` signatures separated by caramel stars (`✦`) with an explicit `Pause Motion` / `Resume Motion` control.
  - **Pinned Horizontal Evening Timeline (`(02)`, `#evening`):** Pinned `100svh` viewport panning across 4 full-width evening chapters (`17h Dusk`, `19h Bistro Table`, `21h Island Night`, `22h Last Order`) with outlined parallax hour numerals, scrubbed progress bar, and live `--day-bg` / `--day-fg` / `--nav-fg` color transitions across 4 WCAG AA verified Banda Neira palettes. Gracefully stacks vertically under `prefers-reduced-motion: reduce`.
  - **Menu Ledger (`(03)`):** 13 verified items across `All`, `Coffee`, `Nutmeg & Tea`, and `Bistro & Bites` with crema curtain-fill hover rows, live search, empty/reset states, and sticky circular SVG badge.
  - **Sticky Difference Statement (`(04)`):** `210svh` scroll section with sticky `mix-blend-mode: difference` headline (`On this island, everyone meets.`) and SplitText character reveal while the 3D cup sweeps across.
  - **Community (`(05)`), Traveler FAQ (`(06)`), Visit & Reservations (`(07)`), & Monumental Footer:** Three honest real-photo slots (`[REAL PHOTO SLOT 01..03]`), SEO FAQ accordion, magnetic circular caramel Maps CTA, WhatsApp visit inquiry drafter, and scrubbed rising `SERENADE` footer letters.
  - **Accessibility Guardrails:** Native OS `cursor: pointer` is preserved (`cursor: none` is never used; the desktop `.cursor-ring` is additive), full keyboard navigation, and complete `prefers-reduced-motion: reduce` fallback.

## Verified Serenade Banda Neira Facts
- **Name:** Serenade Food & Beverage (`Serenade by Signature Banda Naira`, `@official.serenade`).
- **Address:** RT.02, Dwi Warna, Kec. Banda, Maluku 97593 (`4°31'S 129°54'E`, 5 - 10 min walk from Banda Neira Harbor & Fort Belgica).
- **Hours:** Daily `17:00 - 23:00 WIT`, kitchen last order `22:00 WIT`.
- **Details:** Women-owned, `4.4 / 5` on Google Maps (`37 reviews`), English-speaking staff, free parking, dine-in & Instagram DM delivery.
- **Menu (~IDR 20,000 - 25,000):** Caffe Latte, Butterscotch Coffee, Kopi Neira, Espresso & Black Coffee, Nutmeg Creamy, Nutmeg Float, Matcha, Cinnamon Tea, Spaghetti Aglio e Olio (Prawns), Tuna Fried Rice (Nasi Goreng Tuna), Chicken Sambal Matah, Spicy Sambal Fried Chicken, Cheese Ball Croquettes (Kroket Bola Keju).

## Dials
- **ENERGY 3** / **RHYTHM 3** / **MOTION 3 (scrubbed scroll choreography, reduced-motion safe)**

## Verified Contrast Ratios (`contrast-check.py`)
- Espresso dark pairs: `#EADCC7` on `#0D0907` (`14.69:1`), `#F6EFE5` on `#0D0907` (`17.37:1`), `#C3B29B` on `#0D0907` (`9.59:1`), `#D89A5B` on `#0D0907` (`8.21:1`), `#0D0907` on `#D89A5B` (`8.21:1`), `#FFD1C7` on `#3D140E` (`11.65:1`).
- Pinned evening phases: `#FFF0DF` on `#A4441D` (PASS AA), `#1A110B` on `#EBDCC5` (PASS AA), `#E8DAC5` on `#0B1A24` (PASS AA), `#F0E2CD` on `#2A190F` (PASS AA).
- Control borders `#8E7D6C` on `#0D0907` (`5.00:1`), `#16100C` (`4.76:1`), `#241710` (`4.40:1`) exceed WCAG 1.4.11 (`3.0:1`).
