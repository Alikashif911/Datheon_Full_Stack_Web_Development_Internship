/* ============================================================
   Verdant — Task 4
   Catalogue + cart. Vanilla ES6+, no framework, no build step.

   Money is held in integer cents throughout and only formatted
   at the edges — 0.1 + 0.2 problems have no place in a total.
   ============================================================ */

'use strict';

const API_BASE  = 'https://fakestoreapi.com';
const STORE_KEY = 'verdant-cart-v1';
const THEME_KEY = 'verdant-theme';
const CACHE_KEY = 'verdant-catalogue-v1';
const CACHE_TTL = 1000 * 60 * 30;   // 30 minutes

const TAX_RATE      = 0.08;
const SHIP_FLAT     = 995;    // $9.95 in cents
const FREE_SHIP_AT  = 7500;   // $75.00 in cents
const MAX_QTY       = 99;

const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

/* ---------- state ---------- */

let products   = [];          // from the API
let cart       = [];          // [{ id, qty }]
let activeCat  = 'all';
let query      = '';
let sortBy     = 'featured';
let lastFocus  = null;

/* ---------- money ---------- */

const toCents = n => Math.round(Number(n) * 100);
const money   = c => '$' + (c / 100).toFixed(2);

/* ---------- persistence ---------- */

/** localStorage is untrusted input: anything could be in there. */
function loadCart() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(l => l && typeof l === 'object' && Number.isFinite(Number(l.id)))
      .map(l => ({
        id:  Number(l.id),
        qty: Math.min(MAX_QTY, Math.max(1, Math.trunc(Number(l.qty)) || 1))
      }))
      .slice(0, 200);
  } catch (e) {
    return [];
  }
}

function saveCart() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(cart));
  } catch (e) {
    toast('Your basket could not be saved to this browser.');
  }
}

/* ---------- cart operations (named per the brief) ---------- */

function addToCart(id, qty = 1) {
  const line = cart.find(l => l.id === id);
  if (line) {
    line.qty = Math.min(MAX_QTY, line.qty + qty);
  } else {
    cart.push({ id, qty: Math.min(MAX_QTY, Math.max(1, qty)) });
  }
  saveCart();
  paintCart();
  bumpBadge();
}

function removeFromCart(id) {
  cart = cart.filter(l => l.id !== id);
  saveCart();
  paintCart();
}

function updateQuantity(id, qty) {
  const n = Math.trunc(Number(qty));
  if (!Number.isFinite(n) || n <= 0) return removeFromCart(id);
  const line = cart.find(l => l.id === id);
  if (!line) return;
  line.qty = Math.min(MAX_QTY, n);
  saveCart();
  paintCart();
}

/** Returns every figure the basket needs, in cents. */
function calculateTotal() {
  const subtotal = cart.reduce((sum, line) => {
    const p = products.find(x => x.id === line.id);
    return p ? sum + toCents(p.price) * line.qty : sum;
  }, 0);

  const tax      = Math.round(subtotal * TAX_RATE);
  const shipping = subtotal === 0 || subtotal >= FREE_SHIP_AT ? 0 : SHIP_FLAT;

  return { subtotal, tax, shipping, total: subtotal + tax + shipping };
}

const cartCount = () => cart.reduce((n, l) => n + l.qty, 0);

/* ---------- fetching ---------- */

/**
 * FakeStoreAPI is a free public demo service and is intermittently slow or
 * unreachable. One failed request should not mean an empty shop, so:
 *   - every attempt is capped by a timeout rather than hanging
 *   - failures are retried automatically, with a growing gap between tries
 *   - the last good catalogue is cached and shown immediately on return
 */
function fetchWithTimeout(url, ms) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), ms);
  return fetch(url, { signal: ctl.signal, headers: { Accept: 'application/json' } })
    .finally(() => clearTimeout(timer));
}

async function fetchProducts({ tries = 3, timeout = 9000 } = {}) {
  let last;
  for (let n = 0; n < tries; n++) {
    try {
      const res = await fetchWithTimeout(`${API_BASE}/products`, timeout);
      if (!res.ok) throw new Error(`The server answered ${res.status}.`);
      const data = await res.json();
      if (!Array.isArray(data)) throw new Error('The response was not a list of products.');
      return data;
    } catch (err) {
      last = err;
      if (n < tries - 1) await new Promise(r => setTimeout(r, 600 * Math.pow(2, n)));
    }
  }
  throw last;
}

function normalise(data) {
  return data
    .filter(p => p && Number.isFinite(Number(p.id)) && Number.isFinite(Number(p.price)))
    .map(p => ({
      id:       Number(p.id),
      title:    String(p.title ?? 'Untitled'),
      price:    Number(p.price),
      category: String(p.category ?? 'other'),
      image:    typeof p.image === 'string' ? p.image : '',
      rate:     Number(p?.rating?.rate) || 0,
      count:    Number(p?.rating?.count) || 0
    }));
}

function readCache() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const { at, items } = JSON.parse(raw);
    if (!Array.isArray(items) || !items.length) return null;
    return { at: Number(at) || 0, items: normalise(items) };
  } catch (e) { return null; }
}

function writeCache(items) {
  try { localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), items })); }
  catch (e) {}
}

/** Called once products land, from network or cache. */
function adopt(list) {
  products = list;
  const live = new Set(products.map(p => p.id));
  const before = cart.length;
  cart = cart.filter(l => live.has(l.id));
  if (cart.length !== before) saveCart();

  buildFilters();
  buildFooterDepts();

  const depts = new Set(products.map(p => p.category)).size;
  const eyebrow = $('#bandEyebrow');
  if (eyebrow) {
    eyebrow.textContent =
      `${depts} department${depts === 1 ? '' : 's'} — ${products.length} items, stocked live`;
  }

  $('#grid').setAttribute('aria-busy', 'false');
  render();
  paintCart();
}

async function loadProducts() {
  $('#errorBox').hidden = true;
  $('#empty').hidden = true;

  // Show the last known catalogue at once, so a return visit is instant.
  const cached = readCache();
  if (cached) {
    adopt(cached.items);
    if (Date.now() - cached.at < CACHE_TTL) {
      note('');                       // fresh enough; revalidate quietly
    } else {
      note('Showing the last saved catalogue while it refreshes…');
    }
  } else {
    paintSkeletons();
  }

  try {
    const data = await fetchProducts();
    const list = normalise(data);
    if (!list.length) throw new Error('The catalogue came back empty.');
    writeCache(data);
    adopt(list);
    note('');

  } catch (err) {
    const why = err.name === 'AbortError'
      ? 'The catalogue service did not answer in time.'
      : err.name === 'TypeError'
        ? 'The request could not reach the catalogue service.'
        : err.message;

    if (products.length) {
      // We have something on the shelves — keep it, say so quietly.
      note(`${why} Showing the last saved catalogue.`);
    } else {
      $('#grid').textContent = '';
      $('#grid').setAttribute('aria-busy', 'false');
      $('#errorBox').hidden = false;
      $('#errDetail').textContent = `${why} Tried 3 times.`;
      $('#resultCount').textContent = '';
    }
  }
}

function note(msg) {
  const n = $('#staleNote');
  if (!n) return;
  n.textContent = msg;
  n.hidden = !msg;
}

function buildFooterDepts() {
  const ul = $('#footDepts');
  if (!ul) return;
  ul.textContent = '';
  Array.from(new Set(products.map(p => p.category))).sort().forEach(c => {
    const li = document.createElement('li');
    const a = document.createElement('button');
    a.type = 'button';
    a.className = 'linklike';
    a.textContent = label(c);
    a.addEventListener('click', () => {
      activeCat = c;
      $$('.chip').forEach(x => x.setAttribute('aria-pressed', String(x.textContent === label(c))));
      render();
      document.getElementById('catalogue').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    li.appendChild(a);
    ul.appendChild(li);
  });
}

/* ---------- rendering ---------- */

function paintSkeletons() {
  const grid = $('#grid');
  grid.textContent = '';
  grid.setAttribute('aria-busy', 'true');
  for (let i = 0; i < 8; i++) {
    const sk = el('div', 'sk shimmer');
    sk.appendChild(el('div', 'shot'));
    sk.appendChild(el('div', 'line m'));
    sk.appendChild(el('div', 'line s'));
    grid.appendChild(sk);
  }
  $('#resultCount').textContent = 'Loading the catalogue…';
}

/** Pretty label for a raw API category. Handles the API's own
    "jewelery" spelling without pretending it isn't there. */
function label(cat) {
  const map = {
    "men's clothing":   "Men's",
    "women's clothing": "Women's",
    'jewelery':         'Jewellery',
    'jewelry':          'Jewellery',
    'electronics':      'Electronics'
  };
  return map[cat] || cat.replace(/\b\w/g, m => m.toUpperCase());
}

function buildFilters() {
  const wrap = $('#filters');
  wrap.textContent = '';
  const cats = ['all', ...Array.from(new Set(products.map(p => p.category))).sort()];

  cats.forEach(c => {
    const b = el('button', 'chip');
    b.type = 'button';
    b.textContent = c === 'all' ? 'Everything' : label(c);
    b.setAttribute('aria-pressed', String(c === activeCat));
    b.addEventListener('click', () => {
      activeCat = c;
      $$('.chip', wrap).forEach(x => x.setAttribute('aria-pressed', 'false'));
      b.setAttribute('aria-pressed', 'true');
      render();
    });
    wrap.appendChild(b);
  });
}

function visible() {
  const q = query.trim().toLowerCase();
  let list = products.filter(p =>
    (activeCat === 'all' || p.category === activeCat) &&
    (!q || p.title.toLowerCase().includes(q) || label(p.category).toLowerCase().includes(q))
  );

  const by = {
    'price-asc':  (a, b) => a.price - b.price,
    'price-desc': (a, b) => b.price - a.price,
    'rating':     (a, b) => b.rate - a.rate,
    'name':       (a, b) => a.title.localeCompare(b.title)
  }[sortBy];

  return by ? list.slice().sort(by) : list;
}

function render() {
  const list = visible();
  const grid = $('#grid');
  grid.textContent = '';

  $('#empty').hidden = list.length > 0;
  $('#resultCount').textContent = products.length
    ? `${list.length} of ${products.length} ${products.length === 1 ? 'item' : 'items'}`
    : '';

  list.forEach(p => grid.appendChild(card(p)));
  syncAddButtons();
}

/** Badges are derived from fields the API actually returns —
    nothing here is invented stock or discount data. */
function badgeFor(p) {
  if (p.rate >= 4.5)   return 'Top rated';
  if (p.count >= 400)  return 'Popular';
  if (p.price < 20)    return 'Under $20';
  return null;
}

function card(p) {
  const c = el('article', 'card');

  const shot = el('div', 'shot');
  if (p.image) {
    const img = document.createElement('img');
    img.src = p.image;
    img.alt = p.title;
    img.loading = 'lazy';
    img.decoding = 'async';
    // A dead image URL should degrade to the product name, not a broken icon.
    img.addEventListener('error', () => {
      shot.textContent = '';
      const fb = el('div', 'fallback');
      fb.textContent = p.title;
      shot.appendChild(fb);
    }, { once: true });
    shot.appendChild(img);
  } else {
    const fb = el('div', 'fallback');
    fb.textContent = p.title;
    shot.appendChild(fb);
  }
  const tag = badgeFor(p);
  if (tag) {
    const t = el('span', 'tag');
    t.textContent = tag;
    shot.appendChild(t);
  }
  c.appendChild(shot);

  const body = el('div', 'body');

  const dept = el('p', 'dept');
  dept.textContent = label(p.category);
  body.appendChild(dept);

  const h = el('h3', 'name');
  h.textContent = p.title;
  body.appendChild(h);

  if (p.rate) {
    const s = el('div', 'stars');
    const pips = el('span', 'pips');
    const full = Math.round(p.rate);
    pips.textContent = '★'.repeat(full) + '☆'.repeat(5 - full);
    pips.setAttribute('aria-hidden', 'true');
    const txt = document.createElement('span');
    txt.textContent = `${p.rate.toFixed(1)} (${p.count})`;
    s.append(pips, txt);
    s.setAttribute('aria-label', `Rated ${p.rate.toFixed(1)} out of 5 from ${p.count} reviews`);
    body.appendChild(s);
  }

  const row = el('div', 'row');
  const pr = el('span', 'price');
  pr.textContent = money(toCents(p.price));
  const add = el('button', 'add');
  add.type = 'button';
  add.dataset.id = String(p.id);
  add.textContent = 'Add';
  add.addEventListener('click', () => {
    addToCart(p.id);
    toast(`${p.title} added.`);
    syncAddButtons();
  });
  row.append(pr, add);
  body.appendChild(row);

  c.appendChild(body);
  return c;
}

/** Buttons reflect what is already in the basket. */
function syncAddButtons() {
  $$('.add').forEach(b => {
    const line = cart.find(l => l.id === Number(b.dataset.id));
    b.classList.toggle('in', Boolean(line));
    b.textContent = line ? `In basket (${line.qty})` : 'Add';
  });
}

/* ---------- cart painting ---------- */

function paintCart() {
  const n = cartCount();
  const badge = $('#cartCount');
  badge.textContent = String(n);
  badge.dataset.empty = String(n === 0);
  $('#cartBtn').setAttribute('aria-label', n ? `Basket, ${n} item${n === 1 ? '' : 's'}` : 'Basket, empty');

  const box = $('#cartItems');
  box.textContent = '';

  $('#cartEmpty').hidden = n > 0;
  $('#summary').hidden   = n === 0;

  cart.forEach(line => {
    const p = products.find(x => x.id === line.id);
    if (!p) return;
    box.appendChild(cartRow(p, line));
  });

  if (n > 0) {
    const t = calculateTotal();
    $('#sSub').textContent   = money(t.subtotal);
    $('#sTax').textContent   = money(t.tax);
    $('#sShip').textContent  = t.shipping === 0 ? 'Free' : money(t.shipping);
    $('#sTotal').textContent = money(t.total);

    const note = $('#shipNote');
    if (t.shipping === 0) {
      note.textContent = 'Free shipping applied.';
    } else {
      note.textContent = `${money(FREE_SHIP_AT - t.subtotal)} more for free shipping.`;
    }
  }

  syncAddButtons();
}

function cartRow(p, line) {
  const row = el('div', 'ci');

  const shot = el('div', 'ci-shot');
  if (p.image) {
    const img = document.createElement('img');
    img.src = p.image;
    img.alt = '';
    img.addEventListener('error', () => { shot.textContent = ''; }, { once: true });
    shot.appendChild(img);
  }
  row.appendChild(shot);

  const mid = el('div', 'ci-mid');
  const nm = el('p', 'ci-name');
  nm.textContent = p.title;
  const unit = el('span', 'ci-unit');
  unit.textContent = `${money(toCents(p.price))} each`;
  mid.append(nm, unit);

  const q = el('div', 'qty');
  const minus = document.createElement('button');
  minus.type = 'button';
  minus.textContent = '−';
  minus.setAttribute('aria-label', `Reduce quantity of ${p.title}`);
  minus.addEventListener('click', () => updateQuantity(p.id, line.qty - 1));

  const num = el('span', 'n');
  num.textContent = String(line.qty);
  num.setAttribute('aria-label', `Quantity: ${line.qty}`);

  const plus = document.createElement('button');
  plus.type = 'button';
  plus.textContent = '+';
  plus.disabled = line.qty >= MAX_QTY;
  plus.setAttribute('aria-label', `Increase quantity of ${p.title}`);
  plus.addEventListener('click', () => updateQuantity(p.id, line.qty + 1));

  q.append(minus, num, plus);
  mid.appendChild(q);
  row.appendChild(mid);

  const right = el('div', 'ci-right');
  const sum = el('span', 'ci-line');
  sum.textContent = money(toCents(p.price) * line.qty);
  const drop = el('button', 'drop');
  drop.type = 'button';
  drop.textContent = 'Remove';
  drop.setAttribute('aria-label', `Remove ${p.title} from basket`);
  drop.addEventListener('click', () => {
    removeFromCart(p.id);
    toast(`${p.title} removed.`);
  });
  right.append(sum, drop);
  row.appendChild(right);

  return row;
}

/* ---------- drawer + modal ---------- */

let trapHandler = null;

function trapFocus(container) {
  const sel = 'a[href],button:not([disabled]),input,select,textarea,[tabindex]:not([tabindex="-1"])';
  trapHandler = e => {
    if (e.key !== 'Tab') return;
    const nodes = $$(sel, container).filter(n => n.offsetParent !== null);
    if (!nodes.length) return;
    const first = nodes[0], last = nodes[nodes.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };
  container.addEventListener('keydown', trapHandler);
}

function releaseTrap(container) {
  if (trapHandler) container.removeEventListener('keydown', trapHandler);
  trapHandler = null;
}

function openCart() {
  lastFocus = document.activeElement;
  const d = $('#drawer'), s = $('#scrim');
  d.hidden = false; s.hidden = false;
  requestAnimationFrame(() => { d.classList.add('on'); s.classList.add('on'); });
  document.body.classList.add('locked');
  $('#cartBtn').setAttribute('aria-expanded', 'true');
  trapFocus(d);
  $('#closeCart').focus();
}

function closeCart() {
  const d = $('#drawer'), s = $('#scrim');
  d.classList.remove('on'); s.classList.remove('on');
  document.body.classList.remove('locked');
  $('#cartBtn').setAttribute('aria-expanded', 'false');
  releaseTrap(d);
  setTimeout(() => { d.hidden = true; s.hidden = true; }, 380);
  if (lastFocus) lastFocus.focus();
}

function openModal() {
  const t = calculateTotal();
  const lines = $('#mLines');
  lines.textContent = '';

  const put = (k, v, big) => {
    const w = document.createElement('div');
    if (big) w.className = 'big';
    const dt = document.createElement('dt'); dt.textContent = k;
    const dd = document.createElement('dd'); dd.textContent = v;
    w.append(dt, dd);
    lines.appendChild(w);
  };

  put(`Items (${cartCount()})`, money(t.subtotal));
  put('Tax', money(t.tax));
  put('Shipping', t.shipping === 0 ? 'Free' : money(t.shipping));
  put('Total', money(t.total), true);

  $('#mPay').hidden = false;
  $('#mDone').hidden = true;

  const m = $('#modal');
  m.hidden = false;
  requestAnimationFrame(() => m.classList.add('on'));
  document.body.classList.add('locked');
  trapFocus(m);
  $('#mPlace').focus();
}

function closeModal() {
  const m = $('#modal');
  m.classList.remove('on');
  releaseTrap(m);
  document.body.classList.remove('locked');
  setTimeout(() => { m.hidden = true; }, 320);
}

function placeOrder() {
  const no = 'VD-' + Date.now().toString(36).toUpperCase().slice(-6);
  $('#orderNo').textContent = no;
  $('#mPay').hidden = true;
  $('#mDone').hidden = false;
  $('#mClose').focus();

  cart = [];
  saveCart();
  paintCart();
}

/* ---------- small helpers ---------- */

function el(tag, cls) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  return n;
}

let toastTimer = null;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.hidden = false;
  requestAnimationFrame(() => t.classList.add('on'));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    t.classList.remove('on');
    setTimeout(() => { t.hidden = true; }, 320);
  }, 2400);
}

function bumpBadge() {
  const b = $('#cartCount');
  b.classList.remove('bump');
  void b.offsetWidth;
  b.classList.add('bump');
  setTimeout(() => b.classList.remove('bump'), 260);
}

function debounce(fn, ms) {
  let id;
  return (...a) => { clearTimeout(id); id = setTimeout(() => fn(...a), ms); };
}

/* ---------- theme ---------- */

function applyTheme(mode) {
  document.documentElement.setAttribute('data-theme', mode);
  $('#themeBtn').setAttribute('aria-pressed', String(mode === 'dark'));
  try { localStorage.setItem(THEME_KEY, mode); } catch (e) {}
}

/* ---------- wiring ---------- */

function init() {
  cart = loadCart();
  paintCart();

  applyTheme(document.documentElement.getAttribute('data-theme') || 'light');

  $('#themeBtn').addEventListener('click', () => {
    applyTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
  });

  $('#q').addEventListener('input', debounce(e => {
    query = e.target.value;
    render();
  }, 180));

  $('#sort').addEventListener('change', e => { sortBy = e.target.value; render(); });

  $('#clearFilters').addEventListener('click', () => {
    activeCat = 'all'; query = ''; $('#q').value = '';
    $$('.chip').forEach((c, i) => c.setAttribute('aria-pressed', String(i === 0)));
    render();
  });

  $('#cartBtn').addEventListener('click', openCart);
  $('#closeCart').addEventListener('click', closeCart);
  $('#scrim').addEventListener('click', closeCart);
  $('#retryBtn').addEventListener('click', loadProducts);

  $('#checkoutBtn').addEventListener('click', openModal);
  $('#mCancel').addEventListener('click', closeModal);
  $('#mPlace').addEventListener('click', placeOrder);
  $('#mClose').addEventListener('click', () => { closeModal(); closeCart(); });

  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (!$('#modal').hidden) closeModal();
    else if (!$('#drawer').hidden) closeCart();
  });

  loadProducts();
}

document.addEventListener('DOMContentLoaded', init);
