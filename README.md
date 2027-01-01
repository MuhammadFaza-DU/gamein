<p align="center">
  <img src="src/assets/brand/mascot-head.svg" alt="GameIn mascot" width="88">
</p>

<h1 align="center">GameIn</h1>

<p align="center">
  <strong>Explore 1,496 games across eight decades.</strong><br>
  Pick a decade, follow a recommendation into another era, or take a break with a round of Snake.
</p>

<p align="center">
  <a href="https://gamein-8cq.pages.dev/en/"><strong>Explore the decades</strong></a> ·
  <a href="https://gamein-8cq.pages.dev/en/katalog/">Browse the catalog</a> ·
  <a href="https://gamein-8cq.pages.dev/en/arcade/">Play in your browser</a> ·
  <a href="https://gamein-8cq.pages.dev/id/">Bahasa Indonesia</a>
</p>

[![GameIn’s decade explorer with the 1950s selected and Tennis for Two on an oscilloscope](docs/images/decades.webp)](https://gamein-8cq.pages.dev/en/)

## Where to start

**What did tennis look like on an oscilloscope?** Start with
[Tennis for Two](https://gamein-8cq.pages.dev/en/katalog/tennis-for-two/),
released in 1958. Then jump to the [1990s](https://gamein-8cq.pages.dev/en/?era=1990)
and open the collection of 227 games from that decade.

Filter by year, genre, theme, or platform. Try `1990` for a single year,
`1990s` for the decade, or `PS4` for PlayStation 4. Filters take effect as
you select them. You can switch languages or visit a game and return to
the same page of results.

[Read](https://gamein-8cq.pages.dev/en/baca/) covers six games in both
English and Indonesian. Switch languages while reading to open the same
story. All 12 texts are public drafts, marked `noindex, follow` and excluded
from the sitemap. No reviews have been published yet.

## Play a round

All three games run in the browser without an account. Each has a small
twist on a familiar rule.

| Game | What changes as you play |
| --- | --- |
| [Snake](https://gamein-8cq.pages.dev/en/arcade/snake/) | Choose between three pieces of food while avoiding poison and bombs. Rotate your phone and the board adapts without restarting the round. |
| [Breakout](https://gamein-8cq.pages.dev/en/arcade/breakout/) | Each broken brick builds charge. Fill the meter to drive the ball through bricks. Five levels mix three brick strengths and four power-ups, including one with a downside. |
| [Memory Match](https://gamein-8cq.pages.dev/en/arcade/memory-match/) | A mismatch leaves a trace of both symbols that fades over seven seconds. Use it to find pairs as the board grows from 12 to 48 cards across eight stages. |

[![GameIn’s Play page with the Snake, Breakout, and Memory Match boards and their controls](docs/images/arcade.webp)](https://gamein-8cq.pages.dev/en/arcade/)

The games draw their boards, effects, and 24 botanical card illustrations
with Canvas 2D and synthesize sound with Web Audio. The gameplay uses no
image or audio files. The previews above come from the rendered games.

## Run locally

Use **Node.js 26.15.0 or newer**. The project was tested with Node.js 26.15.0
and npm 11.21.3. Run these commands from the repository root:

```sh
npm ci
npm run dev
```

Open [localhost:4321/en/](http://localhost:4321/en/) for English or
[localhost:4321/id/](http://localhost:4321/id/) for Indonesian.
No environment variables are required. `SITE_URL` defaults to the production
origin and controls canonical URLs, language alternates, and the sitemap.
`.env.example` covers optional tooling.

| Command | Purpose |
| --- | --- |
| `npm run check` | Check Astro templates and TypeScript diagnostics. |
| `npm test` | Run the site and game tests with Vitest. |
| `python -m unittest discover -s research/tests -t .` | Run the Python data pipeline tests. |
| `npm run build` | Generate static pages, the sitemap, and `robots.txt`. |
| `npm run preview` | Serve the completed build locally. |

## How it works

Astro 7 builds the bilingual site from local catalog data. Search, filters,
and the arcade run in the browser. There is no application server, user
database, or sign-in flow. With the current dataset, Astro generates 5,009
pages. The redirect from `/` to `/id/` brings the total to 5,010 HTML files.
The sitemap includes 4,744 URLs.

The game engines separate rules from input and drawing. Tests can exercise
movement, collisions, scoring, and card matching without a browser. The
controllers connect those rules to the canvas, controls, sound, and language
settings.

| Directory | Contents |
| --- | --- |
| [`src/games/`](src/games/) | Snake, Breakout, and Memory Match engines, renderers, audio, and controllers |
| [`src/lib/`](src/lib/) | Catalog queries, filters, thumbnails, and content helpers |
| [`src/pages/`](src/pages/) · [`src/i18n/`](src/i18n/) | Page routes, JSON indexes, and English and Indonesian strings |
| [`src/components/`](src/components/) · [`src/layouts/`](src/layouts/) · [`src/styles/`](src/styles/) | Reusable UI, layouts, Tailwind CSS 4, and design tokens |
| [`src/assets/`](src/assets/) | Mascot, game artwork, catalog thumbnails, and arcade previews |
| [`data/`](data/) · [`research/`](research/) | Baseline, corrected, and enriched records, collection scripts, validation, and Python tests |
| [`scripts/`](scripts/) · [`tests/`](tests/) | Build utilities, sitemap generation, and Vitest tests |
| [`design/`](design/) · [`docs/`](docs/) | Brand assets, design references, game specifications, and project notes |

See the [product requirements](PRD.md) and [design guide](DESIGN.md)
for the product scope and interface conventions.

<details>
<summary><strong>Dependency overrides and maintenance</strong></summary>

The project uses strict TypeScript and Vitest 5. Two sets of overrides in
[`package.json`](package.json) are worth checking when upgrading:

- `@astrojs/check` uses `@astrojs/language-server` 2.17.3 and
  `@astrojs/astro2tsx` 0.1.5. Versions 2.17.5 and 0.1.6 together failed
  during `convertToTsx` in the test environment.
- `svgo` 4.1.0 uses `css-select` 7.0.0, `css-what` 8.1.0, and `domutils`
  4.1.2 to address SVG processing audit findings. The pinned `css-select`
  and `css-what` versions exceed SVGO’s declared ranges.

After a clean install, check `npm audit`, `npm ls --all`, types, tests,
the full build, and rendered icons before removing an override.

</details>

<details>
<summary><strong>Production deployment</strong></summary>

**`npm run deploy` rebuilds and publishes `dist/` to Cloudflare Pages.**
Use `npm run preview` for local review. Publishing requires access to the
`gamein` project and [Wrangler](https://developers.cloudflare.com/pages/get-started/direct-upload/)
on your `PATH`. The project does not install Wrangler. Confirm the project,
the `master` production branch, and deployment settings before publishing.
To publish an already tested build, verify that `dist/` is unchanged and run
`wrangler pages deploy dist --project-name=gamein --branch=master` from the
corresponding clean checkout.

</details>

## Data, attribution, and coverage

The [catalog methodology](https://gamein-8cq.pages.dev/en/tentang/#metodologi)
explains how records are collected and checked. The current dataset includes
638 summaries in Indonesian and 1,492 in English. When a summary is missing
in the selected language, GameIn labels and displays the other language
if available. It does not machine-translate summaries. The catalog's own
introductions are separate from the quoted text and these counts.

The [correction log](research/corrections/editorial.json) identifies each
change and its source. The [review script](research/review_catalog.py)
checks the previous values before applying corrections to a separate file.

- **Code:** the [MIT license](LICENSE) covers source code in `src/`,
  `scripts/`, `tests/`, and `research/`. It does not cover catalog data,
  summaries, or third-party images.
- **Summaries:** some are adapted from Wikipedia under
  [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
  The corresponding game pages link to the original articles and credit
  their sources.
- **Artwork:** game images belong to their respective owners and identify
  catalog entries. The [collection script](research/fetch_thumbnails.py)
  checks Steam, Wikimedia Commons, Wikipedia, and image search. The asset
  directory contains 1,495 thumbnails. The catalog displays 1,491 images
  and uses procedural patterns for five missing or uncertain matches.
  The [manifest](design/thumbnail-manifest.json) covers 21 samples.
  Source and license verification is incomplete. Rights holders can
  [request removal](https://github.com/MuhammadFaza-DU/gamein/issues/new).
- **Interface:** Astro and Tailwind CSS use the MIT license. Lucide icons
  are provided through `astro-icon` under the Lucide ISC license.
  [Bricolage Grotesque](https://github.com/ateliertriay/bricolage) and
  [Hanken Grotesk](https://github.com/HankenDesignCo/HankenGrotesk) are
  self-hosted through Fontsource under the SIL Open Font License 1.1.

**Testing limits:** browser checks cover Chromium. Safari, Firefox, touch
on a physical phone, and listening tests for all three games remain open.

Built by [Muhammad Faza](https://github.com/MuhammadFaza-DU).
