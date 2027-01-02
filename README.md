# [meeker.io](https://meeker.io)

John Meeker’s personal site. The opening scene is a kanawa tsugi, a Japanese joint for mending old posts. The halves meet from the side, slide home and lock with a wedge. [shed.js](shed.js) builds it and [glsl.js](glsl.js) repeats the shape for the ray tracer. The light follows the visitor’s clock. Each project has a small Three.js model you can turn by hand.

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

When a project closes, add `"retired": true` to keep its name and miniature under **On the shelf**. It stays clickable while it has a URL. Remove the URL once the site is gone. The shelf appears only when it has an item, and retired projects leave the carousel and social copy. Nothing moves automatically.

### Choose a miniature

Leave out `model` and Jet peeks over a wooden sign with the initials of the first two words. The example above gets **FN**. An unknown key uses the same fallback. To reuse an existing model, add a field such as `"model": "plane"`.

| Key | Miniature | Project |
| --- | --- | --- |
| `gto` | Light blue convertible | 1965 GTO |
| `fossil` | Dinosaur skull | Jetrassic |
| `plate` | License plate | Fetch 50 |
| `plane` | Jet in a propeller plane | Jet Lag |
| `cards` | Ripped card pack | Rip Map |
| `shop` | Card shop | Great Card Hunt |

For a new design, put a file in [models](models) and register its exported function in the [catalogue](models/catalogue.js). Use a lowercase key with letters, numbers, underscores or hyphens. Use the same key in the JSON and render a still before release. The function builds into a Three.js group and returns an animation callback. Its first argument rises from 0 to 1 and back to 0. Its second tracks progress from 0 to 1. The display handles rotation, resizing and reduced motion. The [kit](models/kit.js) supplies the paint, shapes and plinth. Use [Jet](models/jet.js) for the tan coat, white blaze, pink inner ears, pale blue eyes and paws.

## Run locally

From the repository root, start a static server and open [localhost:8000](http://localhost:8000/).

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

No package installation is required. An unbuilt checkout reads `projects.json` in the browser. Vercel runs [prepare.mjs](prepare.mjs) in its checkout so the deployed list works without JavaScript or a second request. If you run `node prepare.mjs` locally, it rewrites `index.html` in place. Rerun it after edits in that checkout. Keep generated changes out of routine project commits.

## Check a preview

Run `node tests/check.mjs` with Node 24. It checks generated HTML, that the live and ray traced joints match, a sample sixth project, animation geometry, Three.js exports, repeated pinch gestures and the `/resume` redirect. Text drawing is simulated. Check final rendering in a browser.

- Open [the local layout checks](http://localhost:8000/tests/layout.html) for compact, portrait and landscape views.
- Drag the timber, tap to separate it, pinch twice and pull the light cord.
- Follow **Selected work**. Hover a row or press its eye on a wide screen, use the arrows on a phone, then cycle through both ends of the list.
- Focus a miniature. Arrow keys turn it, Enter or Space plays it, and Home resets the angle. With reduced motion, play turns it a single step.
- Disable WebGL and check that the project links still work. Check them with JavaScript disabled on a built preview too.

## Stills and visual checks

Open [still mode](./?still=1#work) on a local server or append `?still=1#work` to a preview. It skips both WebGL scenes. Arrow buttons and project links stay usable. On a built site with JavaScript disabled, the HTML pairs each name with its own illustration. A new project without art gets the JM workshop sign in still mode. The live sign uses its project initials.

The renderer in [tests/stills.cjs](tests/stills.cjs) projects the real models at rest with simplified lighting. The resulting WebP files double as visual references. A normal check compares rendered pixels and never updates the references. Review the diff after intentional artwork changes. Run the following in a disposable checkout or keep `node_modules` out of commits.

```sh
npm install --no-save --no-package-lock --ignore-scripts @napi-rs/canvas@0.1.100
node tests/stills.cjs
# Only after an intentional model change
node tests/stills.cjs --write
```

The live page and Vercel build use no npm packages. The visual check covers resting geometry and paint, not live shaders or gesture timing. Also test focus, night lighting, and the transition from motion to stillness on a high-density display.

Lettering uses system fonts, so the comparison skips the areas under it and gives the same answer on a Mac and on Linux. Check lettering by eye.

Run `node tests/links.mjs` to check every project that has a URL. It retries HEAD failures with GET. A failed check calls for inspection, never automatic removal.

[Workshop checks](.github/workflows/workshop.yml) runs the model and visual checks on pull requests and pushes to main. On the first of each month or a manual run it also checks public project destinations. The schedule runs from the default branch once merged, subject to GitHub Actions being enabled. GitHub pauses schedules in public repositories after 60 days without activity, so treat the monthly run as a bonus and start it by hand when in doubt.

## Design notes

- Keep Fell type, a near-black background, the pencil underline and muted brass controls. Keep project rows to names only.
- Build one object per project, in warm light from the left. Keep the camera and shared plinth consistent. Check the full range of movement for intersections.
- The repaired timber takes on a little honey color and Jet’s muzzle lightens slightly between 2026 and 2036. [quality.js](quality.js) clamps both effects. They use the calendar with no saved visitor data. Set `jetAges` to `false` there to keep Jet young.
- After changing the joint or its opening pose, render [joint.webp](joint.webp) and [share.jpg](share.jpg) again. `joint.webp` is the picture shown before the 3D loads and has to line up with its first frame. `share.jpg` is the link preview. Raise its `?v=` number in `index.html` so phones fetch the new one.
- Keep rendering optional. [miniatures.js](miniatures.js) separates the GPU setup from the controls and models. A future WebGPU implementation would still need ports of the grain, lighting and workshop shaders. Keep the fallback path independent.
- Cap resolution while moving and use the actual resting canvas dimensions for both accumulation buffers. Limit idle work to 24 seconds per pass.

## Deploy

Push a feature branch for a Vercel preview on `meeker.io-static`. Review it before merging. Updates to `main` publish to [meeker.io](https://meeker.io). Tests and documentation stay out of the deployment.

[robots.txt](robots.txt) turns away AI training crawlers and leaves search engines and link previews alone. Well-behaved bots follow it. It only covers `meeker.io`, not the project subdomains.

## Source files

- [index.html](index.html) and [work.css](work.css) define the page, fallback picture and responsive layout.
- [shed.js](shed.js), [glsl.js](glsl.js), [air.js](air.js) and [sound.js](sound.js) run the workshop, materials, atmosphere and sound.
- [work.js](work.js) connects project links, preview controls and archived apps. [projects.js](projects.js) builds the active list and shelf. The workshop and miniatures share the bundled `three.min.js`.
