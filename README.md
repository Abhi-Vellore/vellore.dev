# Abhi Vellore · vellore.dev

A map-first personal website inspired by the Northeast Corridor, MTA wayfinding, and New Jersey road geometry. A guided personal journey, interactive pan/zoom maps, a separate Travel atlas, and a lightweight static build; no runtime dependencies, analytics, or external font requests.

## Run

Node.js 22 or newer; no package installation is required.

```sh
npm run build && npm start
```

Open http://localhost:3000. Set `PORT` to use another port. `npm run dev` serves `site/` directly; refresh after editing. `npm test` runs the HTTP smoke and security regression checks.

## Deploy

`npm run build` produces `dist/`, which can be hosted on any static hosting service. The included Node server is for the live preview and needs no dependencies. For a public launch, attach the owner-controlled `vellore.dev` domain to the chosen host, provision HTTPS, then add its canonical URL and sitemap. The Devin App preview is authenticated and is not a public custom-domain deployment.

## Content

- `site/index.html`: biography, experience, research, interests, and contact links.
- `site/app.js`: section wayfinding, email-copy feedback, and Eastern Time clock.
- `site/journey.js` and `site/journey.css`: map cameras, controls, and responsive atlas layout.
- `site/journey-data.js`: verified life chapters and an empty, extensible travel-stop layer.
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

Travel destinations are intentionally empty until confirmed by the owner. Add entries to `travelStops` as `{ id, label, coordinates: [longitude, latitude], description }`; they appear only on the Travel page. Geographic outlines use [Natural Earth public-domain land data](https://www.naturalearthdata.com/about/terms-of-use/), simplified into a self-contained SVG.

### Map controls

Drag with a mouse to explore. On touch screens, enable **Move map** to pan; otherwise swipes scroll the page. Use the zoom and Fit buttons, Ctrl/Command + wheel, or focus the map and use arrow keys, `+`, `-`, and `0`. Guided chapter buttons recenter the selected place; map pins show the matching detail. Reduced-motion preferences disable camera animation.
