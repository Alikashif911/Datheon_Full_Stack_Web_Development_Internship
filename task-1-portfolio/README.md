# Ali Kashif — Portfolio

A single-page developer portfolio in semantic HTML, CSS and vanilla JavaScript.
No build step and no local dependencies — clone it and open it.

**Live:** _add your deployed URL here_

---

## Overview

Warm editorial skin — cream ground, Newsreader display with its true italic, a
sage accent — carried by a fully tokenised palette so the whole page inverts to
a charcoal dark mode from one attribute on `<html>`.

Italic is reserved: the hero's second line, genuine `<em>` emphasis, the card
marks and the footer signature. Project names, spec values and counters are
roman, because they are data rather than emphasis. Form placeholders stay
italic by the usual convention that separates hint text from real input.

The hero is a live canvas: a few hundred agents steered by a simplex noise field
and pushed away from the cursor, drawn as ink strokes. Strokes rather than
additive blending, which is what lets the same scene read on paper *and* on
charcoal — an additively blended particle system can't have a light mode.

## Features

- **Dark / light theme toggle** — persists to `localStorage`, falls back to the
  OS preference, applied before first paint so the page never flashes the wrong
  ground. Every surface colour is a token; no hardcoded values.
- **Live flow-field hero** — simplex-steered agents with cursor repulsion,
  device-pixel aware, paused when the tab is hidden, and reduced to a single
  still frame under `prefers-reduced-motion`.
- **Mobile-first responsive** — CSS Grid and Flexbox through 960 / 800 / 560.
- **Mobile hamburger menu** with `aria-expanded`, Escape to close, and controls
  that stay above the open panel.
- **Project modals** — focus trap, Escape, backdrop dismiss, focus returned to
  the card, scroll locked while open.
- **Smooth scrolling** via Lenis, driven once from the GSAP ticker.
- **Side rail** that tracks the section you're reading.
- **Accessible by default** — skip link, visible focus rings, `aria-live` form
  status, semantic `header` / `nav` / `main` / `section` / `footer`, and every
  text pair measured above 4.5:1 in both themes.

## Tech stack

| Layer | Choice |
|-------|--------|
| Markup | Semantic HTML5 |
| Styling | CSS3 — custom properties, Grid, Flexbox, `clamp`, `svh` |
| Behaviour | Vanilla JavaScript (ES6+) |
| Motion | GSAP 3.12 + ScrollTrigger, Lenis 1.1 |
| Graphics | Canvas 2D, simplex noise |
| Type | Newsreader, Inter, JetBrains Mono |

## Running locally

```bash
git clone <your-repo-url>
cd portfolio
python3 -m http.server 8000
```

Then visit `http://localhost:8000`. The three libraries load from CDN.

## Project structure

```
portfolio/
├── index.html    # Every section, the modal, the theme bootstrap
├── style.css     # Tokens, both themes, layout, components
├── script.js     # Project data, flow field, modal, theme, nav, rail, form
├── assets/
│   └── Ali-Kashif-CV.pdf
└── README.md
```

## Editing content

Projects live in the `WORK` array at the top of `script.js`. Each entry renders
both its card and its modal:

```js
{
  mark:  'HÆ',                      // two-letter card mark
  name:  'Hollow Æther',
  kind:  'Experiment',
  stack: 'Three.js · GSAP · Canvas',
  role:  'Concept, design and build',
  url:   null,                      // null hides the visit button
  desc:  'A paragraph for the modal.'
}
```

Colours live in the `:root` and `[data-theme="dark"]` blocks of `style.css`.

## Wiring the contact form

The form posts to Formspree. Until you paste a real endpoint it says so rather
than faking a success message:

1. Create a form at [formspree.io](https://formspree.io).
2. Replace `YOUR_FORM_ID` in the `<form action>` in `index.html`.

## Deploying

**GitHub Pages** — push to `main`, then Settings → Pages → deploy from `main`, root.

**Vercel / Netlify** — import the repo. No build command; output directory is the root.

## Contact

**Ali Kashif** — Front-end developer and designer, Islamabad, Pakistan
[tscheinx@gmail.com](mailto:tscheinx@gmail.com) · [GitHub](https://github.com/Alikashif911)
