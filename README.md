# Abhi Vellore · vellore.dev

A multi-page personal site with illustrated maps and a light transit influence. Work, interests, a notebook, and a separate Travel atlas; no runtime dependencies, analytics, or external font requests.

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
- `site/mobile.css`: shared phone/tablet composition below 760px, loaded after component styles; single-column reading frames and larger controls without changing map artwork or camera logic.
- `site/journey.js`, `site/travel-camera.js`, and `site/travel.css`: Travel map cameras, controls, and photo-notebook layout.
- `site/travel-destinations.js`: editorial destination groups, folding small neighboring places into city/region pages without deleting the underlying index.
- `site/departures.js` and `site/transit.css`: shared incoming-trains board, track/junction details, and train-car page transitions. These are personal navigation, not live transit information.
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

The public notebook groups the original 140 place labels into 48 city/region destinations: for example, Mahwah belongs to New Jersey, Bærums Verk to Oslo, and Tokyo’s wards to Tokyo. This is an editorial grouping, not a claim of 48 separate trips. Original IDs remain in the source index and accepted in imports/old links; writer links to original IDs can still open their individual drafts. The public destination index supports accent-insensitive search, country filters, shareable URLs, and screen-space clustering that separates as you zoom. Place-center data is adapted from [GeoNames](https://www.geonames.org/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Geographic outlines use [Natural Earth public-domain land and lake data](https://www.naturalearthdata.com/about/terms-of-use/), including the Great Lakes, in self-contained SVGs. Lakes use the Natural Earth 110m lakes dataset, equirectangular projection matching the land layer.

### Writing travel notes

Open `/travel.html?write=1` and choose a destination under **All destinations**. Titles, optional dates, stories, photo paths, descriptions, and captions save as **drafts in that browser only**. **All captions** is a single editing desk across every destination’s photo captions. Open **Backup & restore** to export the notebook or import a backup on another browser. This is not an authenticated publishing CMS, and drafts do not update the public site automatically. Existing browser drafts and legacy imports still work.

All published wording lives in **`site/travel-stories.json`**, keyed by destination ID. To publish, put owner-approved photo files in `site/photos/`, then replace the JSON with the exported file (both the `{ version, notes }` export envelope and a plain destination dictionary are supported). For example, the shape of one entry is:

```json
{
  "tokyo": {
    "title": "",
    "date": "",
    "body": "",
    "photos": [{ "src": "/photos/tokyo-01.jpg", "alt": "", "caption": "" }]
  }
}
```

Photo URLs may be local root-relative paths or HTTPS URLs. Use optimized JPG/WebP/AVIF files with sensitive metadata removed; no private album links or GPS are needed. Captions stay directly beside their photo paths in this one JSON file. The published gallery uses full-width and paired photo spreads, with original aspect ratios and captions underneath. No owner-approved photo assets were supplied for this revision, so the published notebook deliberately remains empty rather than using stock pictures or made-up memories. The Photos extraction and analysis artifacts remain ignored and are not shipped. All note and caption text is rendered as text, never HTML.

The homepage is a separate personal geography, not the travel log. Place buttons zoom into original illustrated local scenes and show personal context, including a concise career thread. These are schematic illustrations, not street-accurate maps. No Secaucus stop or left sidebar appears on Home. The owner-provided college essay and master résumé informed the copy; the private documents, private contact fields, and résumé metrics are not shipped. The Notebook is intentionally a coming-soon page rather than fabricated writing or photos.

### Map controls

Both maps work directly, with no map-mode toggle. Drag with a mouse to explore. On touch, swipe horizontally to pan; vertical gestures scroll the page and native pinch zoom remains available. Use the zoom and Fit buttons, Ctrl/Command + wheel, or focus the map and use arrow keys, `+`, `-`, and `0`. Travel’s zoom-out stops at the world frame rather than shrinking the map into empty space. The Home map retains its own local scene controls. Reduced-motion preferences disable camera and page-transition animations. Navigation remains ordinary links, with modifier-click/new-tab and back/forward behavior preserved.

The shared page directory borrows the black housing, amber dot-matrix lettering, numbered rows, route circles, and white header rule of MTA platform countdown clocks. It is navigation, not a live transit feed: NOW means a page is available; SOON identifies the empty Notebook. The displayed clock is real New York time. References: [MTA countdown-clock program](https://web.archive.org/web/20140714214034/http:/web.mta.info/countdwn_clocks.htm) and [PA/CIS rollout](https://secondavenuesagas.com/2010/04/12/transits-pacis-rollout-enters-brooklyn/). No reference photos or MTA logos ship.

Page changes use a fast lateral blur followed by a 260 ms fade into the destination, with a brief station-name caption—not a train interior. Native cross-document transitions retain arrival state until their actual completion; skipped/unsupported transitions use a short CSS fallback. There is no artificial departure delay.
