# meeker.io

Static HTML, CSS and ES modules. Serve the repo root with a local web server. Branch pushes generate previews and main publishes production.

## Project list

Add an entry at the top of projects.json and push the branch to preview it.

```json
{ "name": "Field Notes", "url": "https://example.org/notes", "blurb": "Sketches from the road." }
```

The name and HTTPS URL are required. Keep the optional blurb short. Vercel runs node prepare.mjs to refresh the spare links and social descriptions from the same file. There are no packages to install.

Without a model, Jet holds a sign with the first letters of the first two words. It also handles an unrecognized model key. To reuse a miniature, add a model field with fossil, plate, plane, cards or shop. For a custom one, register a function in the builders object in miniatures.js and use its key in projects.json. The function receives a Three group and returns an animation callback. The display handles dragging, keyboard controls and reduced motion.

## Workshop

- index.html and work.css hold the page, the fallback picture and the responsive project shelf.
- shed.js handles the timber, touch gestures, light and idle path tracing.
- glsl.js describes wood, stone and floor materials.
- air.js draws dust, fireflies, the pull cord and Jet.
- sound.js makes the sound effects.
- work.js connects the archive and project links to the miniature controls.
- miniatures.js builds the objects on demand. It uses the same trimmed three.min.js as the workshop.
- The full-workshop branch preserves an earlier experiment.

## Checks

Run node tests/check.mjs from the repo root using Node 24. It checks the list, the removed redirect, consecutive pinch gestures, Three exports, vertices, normals and animation transforms. Text painting is stubbed. Open tests/layout.html on the local server to inspect compact, portrait and landscape layouts.

In a browser, open Selected work. Hover a title, choose a preview with the eye button and cycle both ways. Drag a model, tap it and try the keyboard arrows, Home and Enter. Confirm the link under each model opens the intended project. Also check the workshop in reduced motion and with WebGL unavailable.
