/* =====================================================================
   DAYBOOK — task manager & productivity tracker
   Vanilla ES6+. No framework, no build step, no server.
   State lives in one array; localStorage is the only persistence.
   ===================================================================== */
(() => {
  'use strict';

  const $  = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  const STORE_KEY = 'daybook-tasks';
  const CATEGORIES = ['Work', 'Personal', 'Study'];

  /* ---------- STATE ---------- */
  let tasks = [];          // the single source of truth
  let filter = 'all';      // all | active | completed
  let query = '';
  let editingId = null;
  let undo = null;         // { snapshot, label, timer }

  /* ---------- PERSISTENCE -----------------------------------------
     Everything is validated on the way in: localStorage is editable by
     anyone with devtools, so a stored value is untrusted input like any
     other. A malformed entry is dropped rather than crashing the render. */

  function saveToLocalStorage() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(tasks));
    } catch (e) {
      // Private mode or quota exhausted — the app still works for this session.
      console.warn('Could not save:', e.message);
    }
  }

  function loadFromLocalStorage() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];

      return parsed
        .filter(t => t && typeof t === 'object' && typeof t.title === 'string')
        .map(t => ({
          id:       typeof t.id === 'string' ? t.id : uid(),
          title:    String(t.title).slice(0, 500),
          category: CATEGORIES.includes(t.category) ? t.category : 'Work',
          due:      /^\d{4}-\d{2}-\d{2}$/.test(t.due) ? t.due : '',
          done:     Boolean(t.done),
          created:  Number.isFinite(t.created) ? t.created : Date.now()
        }));
    } catch (e) {
      console.warn('Stored data unreadable, starting fresh:', e.message);
      return [];
    }
  }

  const uid = () =>
    Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  /* ---------- DATES -------------------------------------------------
     An <input type="date"> yields "YYYY-MM-DD". new Date() reads that as
     UTC midnight, which lands on the previous day for anyone west of
     Greenwich — so the parts are split and built as a local date. */

  function parseLocal(iso) {
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, m - 1, d);
  }

  function daysFromToday(iso) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return Math.round((parseLocal(iso) - today) / 86400000);
  }

  function dueLabel(iso) {
    const n = daysFromToday(iso);
    if (n === 0) return { text: 'Due today',     state: 'is-today' };
    if (n === 1) return { text: 'Due tomorrow',  state: '' };
    if (n === -1) return { text: '1 day late',   state: 'is-late' };
    if (n < -1)  return { text: `${-n} days late`, state: 'is-late' };
    if (n < 7)   return { text: `Due in ${n} days`, state: '' };
    return {
      text: 'Due ' + parseLocal(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }),
      state: ''
    };
  }

  /* ---------- DERIVED ---------- */
  function visible() {
    const q = query.trim().toLowerCase();
    return tasks.filter(t => {
      if (filter === 'active' && t.done) return false;
      if (filter === 'completed' && !t.done) return false;
      if (q && !t.title.toLowerCase().includes(q) && !t.category.toLowerCase().includes(q)) return false;
      return true;
    });
  }

  /* ---------- RENDER ------------------------------------------------
     Rows are built with createElement and textContent. User-entered text
     is never passed through innerHTML, so a task called
     <img src=x onerror=alert(1)> stays a string instead of becoming markup. */

  const listEl = $('#taskList');

  function icon(path) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', path);
    svg.appendChild(p);
    return svg;
  }

  function makeRow(t, i) {
    const li = document.createElement('li');
    li.className = 'row' + (t.done ? ' is-done' : '');
    li.dataset.id = t.id;

    const idx = document.createElement('span');
    idx.className = 'row__idx';
    idx.textContent = String(i + 1).padStart(2, '0');
    idx.title = 'Drag to reorder';
    idx.setAttribute('aria-hidden', 'true');
    li.appendChild(idx);

    const check = document.createElement('button');
    check.className = 'row__check';
    check.type = 'button';
    check.setAttribute('aria-pressed', String(t.done));
    check.setAttribute('aria-label', (t.done ? 'Mark incomplete: ' : 'Mark complete: ') + t.title);
    check.appendChild(icon('M20 6L9 17l-5-5'));
    check.addEventListener('click', () => toggle(t.id));
    li.appendChild(check);

    const body = document.createElement('div');
    body.className = 'row__body';

    if (editingId === t.id) {
      const input = document.createElement('input');
      input.className = 'row__edit';
      input.value = t.title;
      input.setAttribute('aria-label', 'Edit task');
      input.addEventListener('keydown', e => {
        if (e.key === 'Enter') commitEdit(t.id, input.value);
        if (e.key === 'Escape') { editingId = null; render(); }
      });
      input.addEventListener('blur', () => commitEdit(t.id, input.value));
      body.appendChild(input);
      requestAnimationFrame(() => { input.focus(); input.select(); });
    } else {
      const title = document.createElement('p');
      title.className = 'row__title';
      title.textContent = t.title;             // never innerHTML
      body.appendChild(title);
    }

    const tags = document.createElement('div');
    tags.className = 'row__tags';

    const cat = document.createElement('span');
    cat.className = 'tag tag--cat';
    cat.textContent = t.category;
    tags.appendChild(cat);

    if (t.due) {
      const d = dueLabel(t.due);
      const due = document.createElement('span');
      due.className = 'tag tag--due ' + (t.done ? '' : d.state);
      due.textContent = d.text;
      tags.appendChild(due);
    }
    body.appendChild(tags);
    li.appendChild(body);

    const acts = document.createElement('div');
    acts.className = 'row__acts';

    const edit = document.createElement('button');
    edit.className = 'act'; edit.type = 'button';
    edit.setAttribute('aria-label', 'Edit: ' + t.title);
    edit.appendChild(icon('M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z'));
    edit.addEventListener('click', () => { editingId = t.id; render(); });
    acts.appendChild(edit);

    const del = document.createElement('button');
    del.className = 'act'; del.type = 'button';
    del.setAttribute('aria-label', 'Delete: ' + t.title);
    del.appendChild(icon('M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6'));
    del.addEventListener('click', () => remove(t.id));
    acts.appendChild(del);

    li.appendChild(acts);

    /* Drag only from the index handle, so selecting text doesn't start one. */
    idx.addEventListener('mousedown', () => { li.draggable = true; });
    li.addEventListener('dragend', () => { li.draggable = false; li.classList.remove('is-dragging'); });
    li.addEventListener('dragstart', e => {
      e.dataTransfer.setData('text/plain', t.id);
      e.dataTransfer.effectAllowed = 'move';
      li.classList.add('is-dragging');
    });
    li.addEventListener('dragover', e => { e.preventDefault(); li.classList.add('is-over'); });
    li.addEventListener('dragleave', () => li.classList.remove('is-over'));
    li.addEventListener('drop', e => {
      e.preventDefault();
      li.classList.remove('is-over');
      reorder(e.dataTransfer.getData('text/plain'), t.id);
    });

    return li;
  }

  function render() {
    const rows = visible();
    listEl.replaceChildren(...rows.map(makeRow));

    const done = tasks.filter(t => t.done).length;
    $('#nAll').textContent = tasks.length;
    $('#nActive').textContent = tasks.length - done;
    $('#nDone').textContent = done;

    const pct = tasks.length ? Math.round(done / tasks.length * 100) : 0;
    $('#progFill').style.width = pct + '%';
    $('#progText').textContent = tasks.length
      ? `${done} of ${tasks.length} done · ${pct}%`
      : 'Nothing logged yet.';

    const clearBtn = $('#clearDone');
    clearBtn.disabled = done === 0;
    clearBtn.title = done ? `Delete ${done} completed task${done === 1 ? '' : 's'}` : 'Nothing completed yet';

    const empty = $('#empty');
    empty.hidden = rows.length > 0;
    if (!rows.length) {
      $('#emptyLine').textContent =
        query.trim()           ? `Nothing matches “${query.trim()}”.`
        : filter === 'active'    ? 'No active tasks. All clear.'
        : filter === 'completed' ? 'Nothing completed yet.'
        : 'Your daybook is empty. Add the first thing above.';
    }
  }

  /* ---------- CRUD ---------- */
  function add(title, category, due) {
    title = title.trim();
    if (!title) return false;
    tasks.unshift({ id: uid(), title, category, due, done: false, created: Date.now() });
    saveToLocalStorage();
    render();
    return true;
  }

  function toggle(id) {
    const t = tasks.find(t => t.id === id);
    if (!t) return;
    t.done = !t.done;
    saveToLocalStorage();
    render();
  }

  function commitEdit(id, value) {
    const t = tasks.find(t => t.id === id);
    editingId = null;
    if (t) {
      const next = value.trim();
      if (next) { t.title = next.slice(0, 500); saveToLocalStorage(); }
    }
    render();
  }

  function remove(id) {
    const i = tasks.findIndex(t => t.id === id);
    if (i === -1) return;

    const row = listEl.querySelector(`[data-id="${CSS.escape(id)}"]`);
    const snapshot = tasks.map(t => ({ ...t }));
    const done = () => {
      const [task] = tasks.splice(i, 1);
      saveToLocalStorage();
      render();
      offerUndo(snapshot, `Deleted “${task.title.slice(0, 40)}”`);
    };

    if (row && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      row.classList.add('is-going');
      setTimeout(done, 300);
    } else {
      done();
    }
  }

  function reorder(fromId, toId) {
    if (fromId === toId) return;
    const from = tasks.findIndex(t => t.id === fromId);
    const to   = tasks.findIndex(t => t.id === toId);
    if (from === -1 || to === -1) return;
    const [moved] = tasks.splice(from, 1);
    tasks.splice(to, 0, moved);
    saveToLocalStorage();
    render();
  }

  /* ---------- UNDO ---------- */
  const toast = $('#toast');

  function offerUndo(snapshot, label) {
    clearTimeout(undo?.timer);
    undo = { snapshot, label, timer: setTimeout(hideUndo, 6000) };
    $('#toastText').textContent = label;
    toast.hidden = false;
    requestAnimationFrame(() => toast.classList.add('is-up'));
  }

  function hideUndo() {
    toast.classList.remove('is-up');
    setTimeout(() => { toast.hidden = true; }, 450);
    undo = null;
  }

  $('#undoBtn').addEventListener('click', () => {
    if (!undo) return;
    tasks = undo.snapshot;
    saveToLocalStorage();
    hideUndo();
    render();
  });

  /* ---------- COMPOSE ---------- */
  $('#composeForm').addEventListener('submit', e => {
    e.preventDefault();
    const input = $('#title');
    if (add(input.value, $('#category').value, $('#due').value)) {
      input.value = '';
      $('#due').value = '';
      input.focus();
    } else {
      input.focus();
    }
  });

  /* ---------- FILTERS + SEARCH ---------- */
  $$('.filter').forEach(b => b.addEventListener('click', () => {
    filter = b.dataset.filter;
    $$('.filter').forEach(x => {
      const on = x === b;
      x.classList.toggle('is-on', on);
      x.setAttribute('aria-pressed', String(on));
    });
    render();
  }));

  $('#search').addEventListener('input', e => { query = e.target.value; render(); });

  $('#clearDone').addEventListener('click', () => {
    const removed = tasks.filter(t => t.done).length;
    if (!removed) return;
    const snapshot = tasks.map(t => ({ ...t }));
    tasks = tasks.filter(t => !t.done);
    saveToLocalStorage();
    render();
    offerUndo(snapshot, `Cleared ${removed} completed task${removed === 1 ? '' : 's'}`);
  });

  /* ---------- THEME ---------- */
  const themeBtn = $('#themeBtn'), themeLabel = $('#themeLabel');
  function paintTheme(mode) {
    document.documentElement.setAttribute('data-theme', mode);
    themeLabel.textContent = mode === 'dark' ? 'Light' : 'Dark';
    themeBtn.setAttribute('aria-pressed', String(mode === 'dark'));
    themeBtn.setAttribute('aria-label', mode === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
  }
  paintTheme(document.documentElement.getAttribute('data-theme') || 'light');
  themeBtn.addEventListener('click', () => {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    paintTheme(next);
    try { localStorage.setItem('daybook-theme', next); } catch (e) {}
  });

  /* ---------- KEYBOARD ---------- */
  document.addEventListener('keydown', e => {
    const typing = /^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName);
    if (e.key === '/' && !typing) { e.preventDefault(); $('#search').focus(); }
    if (e.key === 'Escape' && document.activeElement === $('#search')) {
      $('#search').value = ''; query = ''; render(); $('#search').blur();
    }
  });

  /* ---------- BOOT ---------- */
  $('#todayLine').textContent = new Date().toLocaleDateString(undefined, {
    weekday: 'long', day: 'numeric', month: 'long'
  });
  $('#due').min = new Date().toISOString().slice(0, 10);

  tasks = loadFromLocalStorage();
  render();
})();
