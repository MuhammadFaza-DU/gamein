# Brand Prompts — Logo, Icon, Character

Prompt untuk digenerate di Recraft. Semua aset final harus SVG bila memungkinkan. Palet harus mengikuti token GameIn.

## Palet

| Token | Hex | Pakai |
|---|---|---|
| Ink | `#0B100D` | Outline, teks, bidang gelap |
| Surface | `#111713` | Latar sekunder |
| Paper | `#F6F8F2` | Latar terang |
| Lime | `#C6F24E` | Aksen utama |
| Lime deep | `#567015` | Aksen di latar terang |
| Skin | `#C98A5E` | Kulit karakter |
| Skin shadow | `#A96C45` | Bayangan kulit |
| Cream | `#F3E9D2` | Kaos |
| Coral | `#E86A4A` | Aksen sekunder kecil |

## 1. Logo lockup

**Prompt:**

> Design a horizontal logo lockup for a game catalog brand named "GameIn". Left side: a simplified flat vector head of a friendly young male game explorer mascot, facing three-quarter right, short dark ink hair with one lime streak, thick eyebrows, oval eyes, small confident smile, wearing lime headphones around his neck. Right side: the wordmark "GameIn" in a bold geometric grotesque typeface, tight tracking, title case. The word "Game" is ink `#0B100D`; the word "In" is lime `#C6F24E`. Flat vector only, clean 2px ink outline, rounded caps and joins, no gradients, no shadows, no texture, no 3D. Centered optical alignment between mascot head and wordmark. Generous clear space equal to the height of the letter G around the lockup. Transparent background. Deliver as SVG, plus a monochrome ink version and a monochrome paper version.

**Negative prompt:**

> no photorealism, no 3D render, no clay, no plastic, no gradients, no glow, no neon, no purple, no pixel art, no anime, no manga, no chibi, no extra text, no tagline, no watermark, no background scene, no drop shadow, no bevel, no chrome, no fake game screenshot, no copyrighted character, no logo inside logo.

## 2. App icon / favicon

**Prompt:**

> Design a square app icon for "GameIn". Background: ink `#0B100D` rounded square with 22% corner radius. Center: the same young male game explorer mascot head, simplified for small sizes, lime `#C6F24E` skin-free silhouette with ink features, short hair with one lime streak, lime headphones, friendly smile. Keep the head large and centered with 18% padding. No text, no wordmark. Flat vector, 2px ink outline, rounded shapes, no gradients, no shadows, no texture. Must stay legible at 24px and 32px. Deliver as SVG at 1024x1024, plus a monochrome ink-on-paper version and a paper-on-ink version.

**Negative prompt:**

> no letters, no wordmark, no small details, no thin lines under 2px, no 3D, no glow, no gradient, no photo, no background pattern, no multiple characters, no watermark, no border ornament.

## 3. Character sheet

**Prompt:**

> Create a character sheet for "Kai", the GameIn mascot: a friendly young male game explorer, 22 years old, Southeast Asian, warm tan skin `#C98A5E`, short dark ink hair `#0B100D` with one lime `#C6F24E` streak, thick eyebrows, oval dark eyes, small smile, rounded jaw. Outfit: oversized ink bomber jacket with lime zipper and lime cuff stripe, cream tee `#F3E9D2`, dark cargo pants, lime high-top sneakers, lime headphones around the neck, a small game cartridge in one hand. Proportions: 3.5 heads tall, chunky hands, simple rounded shapes. Three poses: waving, holding a cartridge, thumbs up. Flat vector, clean 2px ink outline, rounded caps and joins, flat colors only, one subtle shadow tone per material, no gradients, no texture, no 3D. Transparent background. Deliver each pose as a separate SVG, plus one combined sheet.

**Negative prompt:**

> no photorealism, no 3D, no clay, no plastic, no gradient, no glow, no neon, no purple, no pixel art, no anime, no manga, no chibi, no oversized head, no realistic anatomy, no extra fingers, no text, no watermark, no background scene, no copyrighted character, no weapon.

## 4. UI icon set

**Prompt:**

> Design a consistent set of 28 UI icons for a game catalog interface. 24x24 grid, 1.75px stroke, round caps and round joins, no fill, currentColor, 2px inner padding. Outline style, geometric, friendly, slightly rounded. Icons: search, compass, gamepad, book-open, sun, moon, globe, menu, close, chevron-right, chevron-down, arrow-right, arrow-left, sliders-horizontal, heart, clock, trophy, filter, grid, list, external-link, info, play, pause, rotate-ccw, maximize, check, alert-triangle. Each icon must share the same optical weight and corner radius. Deliver as individual SVG files, 24x24 viewBox, named in kebab-case.

**Negative prompt:**

> no filled icons, no duotone, no gradients, no shadows, no 3D, no thin 1px lines, no thick 3px lines, no rounded square backgrounds, no emoji, no text, no perspective, no pixel art, no neon.

## Cara pakai

1. Generate di Recraft dengan style **vector illustration / flat vector**, background transparan, 1:1 untuk icon, 3:4 untuk character sheet.
2. Jangan pakai auto-enhance yang menambah gradient atau shadow.
3. Setelah generate, cek konsistensi: stroke, radius, mata, dan warna.
4. Export SVG. Jika hanya PNG, vectorize ulang dan rapikan path.
5. Simpan nama file: `brand/logo-lockup.svg`, `brand/icon-app.svg`, `brand/icon-mono.svg`, `brand/kai-wave.svg`, `brand/kai-cartridge.svg`, `brand/kai-thumbs.svg`.
6. Ganti placeholder Lucide di canvas dan Front End setelah aset final tersedia.

## Catatan

- Jangan menambahkan teks lain selain `GameIn`.
- Jangan memakai karakter atau logo yang sudah ada.
- Jangan memakai gradient, glow, atau bayangan. Identitas GameIn dibangun dari bentuk dan warna, bukan efek.
