# meeker.io

Static HTML, CSS and ES modules. Serve the repo root with a local web server. Branch pushes generate previews and main publishes production.

## Project list

In projects.json put the newest project first. Each entry has a name, an HTTPS url, a short blurb and an optional model. The model keys are fossil, plate, plane, cards and shop. An unknown or omitted key gets a carved Jet. The links open directly and still work without WebGL.

Update the spare links and the two description tags in index.html when adding or removing work. Those keep navigation and social previews usable without JavaScript.

## Workshop

- index.html and work.css hold the page, the fallback picture and the responsive project shelf.
- shed.js handles the timber, touch gestures, light and idle path tracing.
- glsl.js describes wood, stone and floor materials.
- air.js draws dust, fireflies, the pull cord and Jet.
- sound.js makes the sound effects.
- work.js connects the archive and project links to the miniature controls.
- miniatures.js builds the five objects on demand. It uses the same trimmed three.min.js as the workshop.
- The full-workshop branch preserves an earlier experiment.

## Checks

Run node tests/check.mjs from the repo root using Node 24. It checks the list, the removed redirect, consecutive pinch gestures, Three exports, vertices, normals and animation transforms. Text painting is stubbed. Open tests/layout.html on the local server to inspect compact, portrait and landscape layouts.

In a browser, open Selected work. Hover a title, choose a preview with the eye button and cycle both ways. Drag a model, tap it and try the keyboard arrows, Home and Enter. Confirm the link under each model opens the intended project. Also check the workshop in reduced motion and with WebGL unavailable.
