# GM. Portfolio, Editorial edition

A static personal portfolio: HTML, CSS and a small JavaScript file. No npm, framework or build step, and no CDN: the two typefaces (Fraunces and Inter) are self-hosted in `assets/fonts` under the SIL Open Font License.

## Run locally

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Files

```
index.html            all content, readable without JavaScript
css/styles.css        layout, light and dark themes, motion
js/main.js            reveals, hiding header, scroll-linked playhead
assets/fonts/         Fraunces and Inter (woff2) with their licences
assets/images/        favicon and social preview
```

## Motion

Each section has one animation that explains the work instead of a generic fade:

- Hero: the headline is unmasked line by line; the "open to remote roles" dot pulses twice.
- IPTV: playlist lines slide in, then the sorted shelves appear.
- Checkpoints: batches fill up to the red resume point, pause, then continue.
- Polling vs live: rapid ticks, then one line that draws with four events.
- Live streaming: the playhead follows the scroll and lights each stage.
- Cloud VPN: the title settles into its weight; store links follow.
- ReferralAlly: the flow line draws and each step appears as it is reached.
- Path: the timeline steps in, one entry at a time.

Rules: ease-out curves, transform and opacity only, every element visible by default, and with "reduce motion" turned on the page shows its finished state.
