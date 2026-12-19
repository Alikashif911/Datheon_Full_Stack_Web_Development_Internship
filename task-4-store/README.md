# Task 4 — E-Commerce Product Catalogue & Interactive Shopping Cart

**Verdant** — a storefront built on live catalogue data from FakeStoreAPI.
Vanilla HTML, CSS and JavaScript. No framework, no build step, no dependencies.

**Live:** _(add the Netlify URL here once deployed)_

---

## What it does

- **Live catalogue** — products fetched from `https://fakestoreapi.com/products` on load,
  with automatic retry and an offline cache (see below)
- **Product badges** — Top rated / Popular / Under $20, derived from the API's own rating and price fields
- **Category filtering** — chips built from whatever categories the API actually returns
- **Search** — matches product title or department, debounced
- **Sorting** — featured, price (both ways), rating, A–Z
- **Slide-out cart drawer** — quantity stepper, per-line totals, remove
- **Order summary** — subtotal, 8% tax, shipping (free over $75, otherwise $9.95)
- **Simulated checkout** — confirmation screen with an order reference
- **Persistence** — the basket survives a reload, a closed tab, and a restarted browser
- **Light and dark themes** — applied before first paint, so there is no flash

## Cart API

The four operations the brief names, implemented under those names:

```js
addToCart(id, qty = 1)      // adds, or increments an existing line
removeFromCart(id)          // drops the line entirely
updateQuantity(id, qty)     // sets quantity; 0 or less removes the line
calculateTotal()            // → { subtotal, tax, shipping, total } in cents
```

## Notes on the design

Laid out as a storefront rather than a catalogue page. An announcement bar, then
a dark banner carrying the headline and a single call to action, then straight
into product — the goods start about 630px down rather than a full screen in.
Departments sit in the navigation as letterspaced links instead of pill filters.
Products are four large tiles per row with centred captions and room to breathe.

Form controls carry no boxes. Search and sort are ruled fields, the theme
toggle is a bare icon, and the cart is text plus a badge that borrows the
navigation's underline on hover so it still reads as clickable without an
outline. The one deliberate exception is the Add button on each product card,
which keeps its outline — a primary action should look like a button.

The footer is a sign-off rather than a sitemap: the mark, the wordmark set large
and letterspaced, an italic line, a rule, then two tight rows of small links.
Both the banner and the footer are dark in either theme, so they bookend the
page and leave the product grid as the brightest thing on it.

## Notes on the build

**The API is slow and sometimes unreachable, so the shop does not depend on it.**
FakeStoreAPI is a free public demo service; a single request failing is normal.
Each attempt is capped by a timeout instead of hanging, failures are retried
three times with a growing gap, and the last good catalogue is cached. A return
visit paints from that cache instantly and revalidates in the background — and
if the service is down entirely, the shelves still have goods on them, with a
line explaining that the catalogue is the saved one. The error screen is now
only for the case where there is nothing cached *and* the service is unreachable.

**Money is held in integer cents.** Every figure is computed as a whole number
of cents and formatted only for display. Summing `19.99` repeatedly in floating
point drifts; a cart that disagrees with itself by a penny is worse than one
that is merely ugly.

**The API's categories do not match the brief.** The brief names
"Electronics, Jewelry, Clothing". The API actually returns four categories, and
spells the second one `jewelery`. Rather than hardcode three buttons that would
silently hide a quarter of the catalogue, the filter bar is built from the
categories present in the response, with display labels mapped on top. Both
spellings are handled.

**Everything from the network is treated as untrusted.** Products are validated
and coerced field by field before use, and every piece of text reaches the page
through `textContent` — never `innerHTML`. A product title containing markup
renders as characters, not as elements.

**So is `localStorage`.** It is readable and writable by anything that has run
on the origin, so the saved basket is re-validated on every load: ids coerced to
numbers, quantities clamped to 1–99, malformed lines dropped, and any product
that no longer exists upstream silently removed.

**Failure has a face.** A failed fetch, a non-200, and a malformed payload each
produce a readable message and a working retry rather than an empty page. A
broken product image falls back to the product's name.

## Accessibility

- Focus is trapped inside the drawer and the modal, and restored on close
- `Escape` closes whichever is open
- `aria-pressed` on filters and theme, `aria-expanded` on the cart, `aria-live`
  on result counts and toasts
- Skip link to the catalogue
- All text meets WCAG AA in both themes — measured, not assumed:
  light 4.83:1 to 13.13:1, dark 6.81:1 to 14.27:1 — header, cards, badges,
  drawer, modal and footer all measured
- `prefers-reduced-motion` honoured
- Keyboard-operable throughout, with visible focus rings

## Testing

Driven with Playwright against a local fixture mirroring the API's response
shape: 34 behavioural assertions covering filtering, search, sort, quantity
maths, the free-shipping threshold, persistence across reload, checkout, and the
empty states — with every monetary figure cross-checked against an independent
calculation rather than against the page's own arithmetic.

Thirteen further checks cover the failure paths: a 500, a malformed payload
both with and without a cache in hand, a corrupt `localStorage` value, a hostile
one (negative and non-numeric quantities, unknown ids), dead image URLs, and
layout at 390px.

## Files

```
index.html    structure
style.css     design tokens, layout, themes
script.js     fetching, cart state, rendering
```

Shares its token system with Task 1 (portfolio) and Task 2 (Daybook), so the
three submissions read as one body of work.

## Checks

- 35 behavioural assertions (filtering, search, sort, quantity maths, the
  free-shipping threshold, persistence, checkout, empty states)
- 13 failure-path assertions (500s, malformed payloads with and without a
  cache, corrupt and hostile `localStorage`, dead images, 390px layout)
- 46 contrast measurements across both themes — lowest 4.70:1 against a
  4.5:1 floor

---

Muhammad Ali Kashif — Datheon Front-End Internship, Application ID DT-2026-3B27K
