# meeker.io

Plain HTML, CSS and JavaScript. No build step. Pushing to `main` puts it live on Vercel.

## Add a project

Edit `projects.json`. Newest goes at the top:

```json
{ "name": "New Thing", "url": "https://newthing.meeker.io" },
```

Every line needs a comma after it except the last one. Links must start with `https://`.
That's all: push it, or press Commit on GitHub, and it's live in under a minute.

## What's what

- `index.html`: the page and its styles
- `shed.js`: the timber, touch, light and ray tracing
- `glsl.js`: how the wood, stone and floor look
- `air.js`: dust, fireflies, the light cord, the dog
- `sound.js`: every sound, made in code
- `full-workshop` branch: the overcooked version, kept for fun
