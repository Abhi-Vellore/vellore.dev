# Abhi Vellore · vellore.dev

A multi-page personal atlas inspired by the Northeast Corridor, New Jersey roads, and the unexpected turn. Illustrated pan/zoom maps, work, interests, a notebook, and a separate Travel atlas; no runtime dependencies, analytics, or external font requests.

## Run

Node.js 22 or newer; no package installation is required.

```sh
npm run build && npm start
```

Open http://localhost:3000. Set `PORT` to use another port. `npm run dev` serves `site/` directly; refresh after editing. `npm test` runs the HTTP smoke and security regression checks.

## Deploy

`npm run build` produces `dist/`, which can be hosted on any static hosting service. The included Node server is for the live preview and needs no dependencies. For a public launch, attach the owner-controlled `vellore.dev` domain to the chosen host, provision HTTPS, then add its canonical URL and sitemap. The Devin App preview is authenticated and is not a public custom-domain deployment.

## Content

- `site/index.html`: full-width illustrated personal map, introduction, and career highlights.
- `site/home-map.js` and `site/home-map.svg`: pan/zoom camera and original local illustrations (Princeton, West Windsor, and New York).
- `site/detours.html`: maps, Bhangra, music, basketball, NFL modeling, and SchoolPool.
- `site/work.html`: selected career stops, projects, and research.
- `site/notebook.html`: explicitly coming-soon space for writing, thoughts, and photos; no invented posts.
- `site/now.html`: current chapter and contact details.
- `site/site.js` and `site/atlas-site.css`: shared page behavior and visual identity.
- `site/journey.js` and `site/journey.css`: Travel map cameras, controls, and responsive atlas layout.
- `site/travel-data.js`: the owner-authorized place index, separate from the homepage.
- `site/travel-notebook.js`, `site/travel-utils.js`, and `site/travel-stories.json`: search, clustering, browser drafts, and published field notes.
- `site/travel.html`: the separate World / United States travel atlas.
- `site/styles.css`: responsive layout and visual identity, including reduced-motion handling.
- `site/fonts/`: self-hosted DM Sans and Space Grotesk, each with its SIL Open Font License.

### Public content sources

Checked December 22, 2026. Public profiles can be outdated; the owner should approve personal wording before a public launch.

- [Princeton JRCPPF profile](https://jrc.princeton.edu/people/abhi-vellore): ECE, Class of 2025, hometown and hobbies.
- [Butler College profile](https://butlercollege.princeton.edu/people/abhi-vellore-25): West Windsor, Bhangra, and RCA background.
- [LinkedIn](https://www.linkedin.com/in/abhi-vellore/): Crosby, Scale AI, WestBridge, Princeton research experience, and education.
- [arXiv paper](https://arxiv.org/abs/2604.08885): title, coauthors, and uncertainty-quantification research summary.

The corridor map is a stylized illustration, not geographic navigation, live transit data, or a claim about a daily commute. No private repository content or invented projects are published. Contact email was provided by the requester’s dispatching session.

Travel destinations live only on the separate Travel page. The 140 place entries comprise owner-authorized Google Photos Places labels plus the owner-named Shenandoah stop. These are place groups, not a claim of 140 separate trips. Local places are retained; an airplane-window-only Germany group is explicitly marked in transit and not counted as a ground visit. Coordinates are generalized city/area centers, not private photo GPS. No photos, private search links, trip dates, or invented personal stories are published.

The index supports accent-insensitive search, country filters, shareable destination URLs, and screen-space clustering. Every entry has a field-notes page, including Chicago, Shenandoah, and Cancún. Place-center data is adapted from [GeoNames](https://www.geonames.org/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), with generalized area centers for small localities. Geographic outlines use [Natural Earth public-domain land data](https://www.naturalearthdata.com/about/terms-of-use/), simplified into a self-contained SVG.

### Writing travel notes

Open `/travel.html?write=1` and choose a destination. Titles, optional dates, and stories save as **drafts in that browser only**. Export notes to keep a backup or send the JSON file for publication; import restores an exported notebook on another browser. This is not an authenticated publishing CMS, and drafts do not update the public site automatically. Published stories are read from `site/travel-stories.json`, keyed by destination ID with `{ title, date, body }`. All note text is rendered as text, never HTML. The Photos extraction and analysis artifacts remain ignored and are not shipped.

The homepage is a separate personal geography, not the travel log. Place buttons zoom into original illustrated local scenes and show personal context, including a concise career thread. These are schematic illustrations, not street-accurate maps. No Secaucus stop or left sidebar appears on Home. The owner-provided college essay and master résumé informed the copy; the private documents, private contact fields, and résumé metrics are not shipped. The Notebook is intentionally a coming-soon page rather than fabricated writing or photos.

### Map controls

Drag with a mouse to explore. On touch screens, enable **Move map** to pan; otherwise swipes scroll the page. Use the zoom and Fit buttons, Ctrl/Command + wheel, or focus the map and use arrow keys, `+`, `-`, and `0`. Guided chapter buttons recenter the selected place; map pins show the matching detail. Reduced-motion preferences disable camera animation.
