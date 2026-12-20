# GM. Portfolio, dark immersive edition

A static personal portfolio: HTML, CSS and JavaScript, no framework and no CDN. Fonts (Inter, Fraunces) are self-hosted in `assets/fonts` under the SIL Open Font License.

## Run locally

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000. (A local server is needed: the globe loads as an ES module.)

## Files

```
index.html          all content, readable without JavaScript
css/styles.css      layout, project motion graphics, reveals
js/main.js          reveals, header, card tilt, plays graphics only while on screen
js/globe.js         the 3D network globe, bundled and minified (Three.js r187, MIT)
src/globe.js        readable source of js/globe.js
assets/fonts/       Inter and Fraunces with their licences
assets/images/      favicon, social preview, grain texture
```

## The globe

`src/globe.js` draws the Earth as a sphere of dots with country borders (`assets/data/borders.json`, made from Natural Earth via world-atlas), a labelled Islamabad marker, and arcs with travelling pulses from Islamabad to cities on every continent. The connections are a picture of working worldwide, not a map of real servers. The globe keeps Islamabad facing the viewer, sways gently, tilts toward the mouse, pauses when off screen, and shows one still frame with reduced motion. Without WebGL a dotted fallback circle shows instead.

To change it, edit `src/globe.js`, then rebuild (needs Node once, no project setup):

```sh
npx -y -p esbuild -p three@0.187.0 esbuild src/globe.js --bundle --minify --format=esm --outfile=js/globe.js
```

If that resolves `three` incorrectly, run it in a scratch folder after `npm i three@0.187.0 esbuild`.

## Motion

- Hero: the headline rises line by line, the globe fades in and drifts as you scroll.
- Tech marquee between the hero and the work.
- Each project card has its own looping graphic: playlists sorting into shelves (IPTV), a quality ladder and live playhead (streaming), packets through an encrypted tunnel (Cloud VPN), a physician network forming (ReferralAlly), targeting across apps (ad platform).
- Cards lean toward the mouse; graphics only run while visible.

With "reduce motion" turned on, every graphic shows its finished state and nothing loops.
