# Daybook — Task Manager & Productivity Tracker

**Task 2** of the Datheon front-end internship.

A productivity application with complete task CRUD, categories, due dates,
status filters and search — persisted entirely to browser `localStorage`.
Zero server dependencies, zero build step, zero npm.

**Live:** _add your deployed URL here_

---

## Requirements met

| Requirement | Implementation |
|---|---|
| Create | Input bar with category selector and optional due date |
| Read | Ledger list, newest first, re-rendered from one state array |
| Update | Inline title editing (click the pencil, `Enter` to save, `Esc` to cancel) and completion toggle |
| Delete | Row removal, and bulk *Clear completed*, both with a 6-second **Undo** rather than a confirm dialog |
| Categories | Work · Personal · Study |
| Due dates | Stored as `YYYY-MM-DD`, shown relatively — *Due today*, *Due tomorrow*, *3 days late* |
| Mark complete | Animated check, struck title, progress bar updates |
| Filter by status | All · Active · Completed, each with a live count |
| localStorage persistence | `saveToLocalStorage()` / `loadFromLocalStorage()` — survives reload |
| Responsive | Mobile-first, single breakpoint at 560px |
| CSS transitions | Completion, deletion, drag state, theme change |

## Beyond the brief

The brief asked for drag-and-drop reordering **or** quick search filtering.
Both are implemented.

- **Drag to reorder** — grab the row number. Drag starts only from the handle,
  so selecting a task title never begins a drag. New order is persisted.
- **Search** — filters title and category as you type, and composes with the
  status filters rather than replacing them.
- **Undo on every deletion** — single rows and bulk *Clear completed* alike.
  Undo restores a snapshot of the whole array, so order and completion state
  come back exactly as they were. A reversible action needs no confirm dialog,
  which removes a click from the common path. *Clear completed* also disables
  itself when there is nothing completed, rather than looking broken.
- **Keyboard** — `Enter` adds, `/` focuses search, `Esc` clears it or cancels
  an edit in progress.
- **Dark / light theme** carried over from Task 1, applied before first paint.
- **Accessibility** — skip link, `aria-pressed` on toggles, `aria-live` on the
  list, visible focus rings, `prefers-reduced-motion` respected, and every
  text/background pair measured above 4.5:1 in both themes.

## Two things worth reading the source for

**User input is never passed through `innerHTML`.** Rows are built with
`createElement` and `textContent`, so a task titled
`<img src=x onerror=alert(1)>` is stored and displayed as that literal string
instead of becoming an element. Tested.

**Stored data is validated on load.** `localStorage` is editable by anyone with
devtools, so what comes back out is untrusted input. `loadFromLocalStorage()`
checks the shape of every entry, coerces types, clamps the title length and
drops malformed records rather than letting them reach the render.

## State model

One array is the single source of truth. Every mutation writes to it, calls
`saveToLocalStorage()`, then re-renders from scratch.

```js
{
  id:       'm4x9k2a1b',     // generated
  title:    'Ship the task manager',
  category: 'Work',          // Work | Personal | Study
  due:      '2026-12-19',    // YYYY-MM-DD, or ''
  done:     false,
  created:  1766142000000
}
```

Due dates are parsed by splitting the parts and building a **local** date.
`new Date('2026-12-19')` is read as UTC midnight, which lands on the previous
day for anyone west of Greenwich — a bug that only shows up for some users in
some timezones, which is the worst kind.

## Running locally

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000`. No dependencies to install.

## Files

```
task-2-task-manager/
├── index.html    # Structure: compose bar, filters, list, toast
├── style.css     # Shared design tokens with Task 1, ledger treatment
├── script.js     # State, persistence, CRUD, filters, search, drag, theme
└── README.md
```

## Stack

Semantic HTML5 · CSS3 custom properties and Grid · Vanilla JavaScript (ES6+) ·
localStorage API · CSS transitions. No libraries.

---

**Ali Kashif** — [tscheinx@gmail.com](mailto:tscheinx@gmail.com) · [GitHub](https://github.com/Alikashif911)
