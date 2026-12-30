# [meeker.io](https://meeker.io)

John Meeker’s personal site. The opening scene is a Japanese timber joint you can take apart. The light follows the visitor’s clock. Each project has a small Three.js model you can turn by hand.

## Add a project

1. Check the destination on a phone and desktop.
2. Insert an object at the top of [projects.json](projects.json). List order is display order. Put a comma between objects.
3. Run `node tests/check.mjs`, push your branch and open its Vercel preview. Check the title and the **Open** link both lead to the correct site.

```json
{
  "name": "Field Notes",
  "url": "https://example.org/notes"
}
```

Only `name` and an HTTPS `url` are required. The list shows names only. The build renders the list into HTML and uses the first five names for the page and social descriptions. Edit only the JSON for routine additions.

### Choose a miniature

Leave out `model` and Jet peeks over a wooden sign with the initials of the first two words. The example above gets **FN**. An unknown key uses the same fallback. To reuse an existing model, add a field such as `"model": "plane"`.

| Key | Miniature | Project |
| --- | --- | --- |
| `fossil` | Dinosaur skull | Jetrassic |
| `plate` | License plate | Fetch 50 |
| `plane` | Jet in a propeller plane | Jet Lag |
| `cards` | Ripped card pack | Rip Map |
| `shop` | Card shop | Great Card Hunt |

For a new design, add a function to `builders` in [miniatures.js](miniatures.js) and use its key in the JSON. The function builds into a Three.js group and returns an animation callback. Its first argument rises from 0 to 1 and back to 0. Its second tracks progress from 0 to 1. The display handles rotation, resizing and reduced motion. Colors are aged toward the timber automatically. Use `jet()` and `paws()` for Jet: tan coat, white blaze, pink inside the ears, pale blue eyes.

## Run locally

From the repository root, start a static server and open [localhost:8000](http://localhost:8000/).

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

No package installation is required. An unbuilt checkout reads `projects.json` in the browser. Vercel runs [prepare.mjs](prepare.mjs) in its checkout so the deployed list works without JavaScript or a second request. If you run `node prepare.mjs` locally, it rewrites `index.html` in place. Rerun it after edits in that checkout. Keep generated changes out of routine project commits.

## Check a preview

Run `node tests/check.mjs` with Node 24. It checks generated HTML, a sample sixth project, animation geometry, Three.js exports, repeated pinch gestures and the `/resume` redirect. Text drawing is simulated. Check final rendering in a browser.

- Open [the local layout checks](http://localhost:8000/tests/layout.html) for compact, portrait and landscape views.
- Drag the timber, tap to separate it, pinch twice and pull the light cord.
- Follow **Selected work**. Hover a row or press its eye on a wide screen, use the arrows on a phone, then cycle through both ends of the list.
- Focus a miniature. Arrow keys turn it, Enter or Space plays it, and Home resets the angle. With reduced motion, play turns it a single step.
- Disable WebGL and check that the project links still work. Check them with JavaScript disabled on a built preview too.

## Deploy

Push a feature branch for a Vercel preview on `meeker.io-static`. Review it before merging. Updates to `main` publish to [meeker.io](https://meeker.io). Tests and documentation stay out of the deployment.

## Source files

- [index.html](index.html) and [work.css](work.css) define the page, fallback picture and responsive layout.
- [shed.js](shed.js), [glsl.js](glsl.js), [air.js](air.js) and [sound.js](sound.js) run the workshop, materials, atmosphere and sound.
- [work.js](work.js) connects project links, preview controls and archived apps. The workshop and miniatures share the bundled `three.min.js`.
