# Datheon — Full Stack Web Development Internship

Task submissions for the Datheon four-week front-end programme.
Application ID: **DT-2026-3B27K**

| Task | Project | Status | Live |
|------|---------|--------|------|
| 1 | Personal Developer Portfolio & Project Showcase | Complete | [datheon-task-1.netlify.app](https://datheon-task-1.netlify.app/) |
| 2 | Dynamic Task Manager & Productivity Tracker (CRUD) | Complete | [datheon-task-2.netlify.app](https://datheon-task-2.netlify.app/) |
| 3 | Real-Time Weather Forecast & Climate Telemetry App | Not started | — |
| 4 | — | Not started | — |

---

## Task 1 — Personal Developer Portfolio

A single-page developer portfolio in semantic HTML, CSS and vanilla JavaScript.
No build step and no local dependencies.

**Folder:** [`task-1-portfolio/`](./task-1-portfolio)

### Requirements met

| Requirement | Where |
|---|---|
| Semantic HTML5 structure | `header`, `nav`, `main`, five `section`s, `aside`, `footer` |
| Projects, credentials, skills, contact | Work / About / Craft / Desk / Contact |
| Mobile-first responsive (Flexbox + Grid) | Breakpoints at 560, 800, 960 |
| Dark / light theme toggle | `localStorage` + OS fallback, applied pre-paint |
| Smooth scrolling navigation | Lenis, driven once from the GSAP ticker |
| Mobile hamburger menu | `aria-expanded`, Escape to close |
| Project modal popups | Focus trap, Escape, backdrop dismiss |
| Live deployment | [datheon-task-1.netlify.app](https://datheon-task-1.netlify.app/) |
| Public repo with clean README | This repository |

### Beyond the brief

- **Live canvas hero** — a few hundred agents steered by a simplex noise field
  and pushed away from the cursor, drawn as ink strokes. Drawn with strokes
  rather than additive blending so the scene inverts cleanly for dark mode.
- **Accessibility** — skip link, visible focus rings, `aria-live` form status,
  full `prefers-reduced-motion` support, and every text pair measured above
  4.5:1 contrast in both themes.
- **Project status system** — each card declares whether it is live,
  client-owned or undeployed, so no card links nowhere without saying why.

### Stack

Semantic HTML5 · CSS3 custom properties, Grid, Flexbox · Vanilla JavaScript
(ES6+) · GSAP 3.12 + ScrollTrigger · Lenis 1.1 · Canvas 2D

### Running locally

```bash
cd task-1-portfolio
python3 -m http.server 8000
```

---

## Task 2 — Daybook, Task Manager & Productivity Tracker

A productivity application with complete task CRUD, persisted entirely to
browser `localStorage`. No server, no build step, no libraries.

**Folder:** [`task-2-task-manager/`](./task-2-task-manager)

### Requirements met

| Requirement | Where |
|---|---|
| Create | Input bar with category selector and optional due date |
| Read | Ledger list re-rendered from one state array |
| Update | Inline title editing and completion toggle |
| Delete | Single row and bulk clear, both with a 6-second Undo |
| Categorise tasks | Work · Personal · Study |
| Set due dates | Shown relatively — *Due today*, *Due tomorrow*, *3 days late* |
| Mark complete | Animated check, struck title, progress bar |
| Filter by status | All · Active · Completed, each with a live count |
| localStorage persistence | `saveToLocalStorage()` / `loadFromLocalStorage()` |
| Responsive | Mobile-first, breakpoint at 560 |
| Live deployment | [datheon-task-2.netlify.app](https://datheon-task-2.netlify.app/) |

### Beyond the brief

The suggested approach offered drag-and-drop reordering **or** quick search
filtering. Both are implemented.

- **Drag to reorder** — from the row number only, so selecting a task title
  never starts a drag. New order persists.
- **Search** — matches title and category, and composes with the status
  filters rather than replacing them.
- **Undo on every deletion** — restores a snapshot of the whole array, so order
  and completion state return exactly as they were.
- **XSS-safe rendering** — rows are built with `createElement` and
  `textContent`, never `innerHTML`. A task titled `<img src=x onerror=…>` is
  stored and shown as that literal string.
- **Validated on load** — `localStorage` is editable by anyone with devtools,
  so entries are shape-checked, type-coerced and length-clamped on the way back
  in; malformed records are dropped rather than reaching the render.
- **Keyboard** — `Enter` adds, `/` focuses search, `Esc` clears or cancels.
- Shares its design tokens with Task 1, so the two read as one body of work.

### Stack

Semantic HTML5 · CSS3 custom properties and Grid · Vanilla JavaScript (ES6+) ·
localStorage API · CSS transitions. No libraries.

### Running locally

```bash
cd task-2-task-manager
python3 -m http.server 8000
```

---

**Ali Kashif** — Islamabad, Pakistan
[tscheinx@gmail.com](mailto:tscheinx@gmail.com) · [GitHub](https://github.com/Alikashif911) · [LinkedIn](https://www.linkedin.com/in/ali-kashif-5747ab379/)
