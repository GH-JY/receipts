// Boot, the hash router and the filter wiring. This is the only module that
// knows a URL exists; the board, the receipt and the price check just render
// what it hands them. Detail and compare are pulled in with a literal import()
// so the first load stays three modules and the data.

import { DEALS, GROUPS } from './data.js';
import { esc } from './format.js';
import { renderBoard } from './board.js';
import {
  ALL, OFFS, SORTS, activeFilters, buildQuery, categories, readState, selectDeals, stores,
} from './query.js';

const $ = (sel) => document.querySelector(sel);
const els = {
  view: $('#view'),
  form: $('#search-form'),
  q: $('#q'),
  store: $('#store'),
  sort: $('#sort'),
  catChips: $('#cat-chips'),
  offChips: $('#off-chips'),
  clear: $('#clear'),
  live: $('#live'),
};

const allCats = categories(DEALS);
const allStores = stores(DEALS);
const qc = (window.__qc = { route: 'board', visible: 0, total: DEALS.length });
window.__ready = false;

let state = readState(new URLSearchParams());
let routeSeq = 0;

/* The furniture that never changes between paints ------------------------- */

function buildFurniture() {
  $('#stat-deals').textContent = String(DEALS.length);
  $('#stat-stores').textContent = String(allStores.length);
  $('#stat-cats').textContent = String(allCats.length);

  els.store.insertAdjacentHTML('beforeend', allStores
    .map((store) => `<option value="${store}">${store}</option>`).join(''));
  els.sort.innerHTML = SORTS
    .map((sort) => `<option value="${sort.id}">${sort.label}</option>`).join('');

  const catCount = new Map();
  DEALS.forEach((deal) => catCount.set(deal.category, (catCount.get(deal.category) || 0) + 1));
  els.catChips.innerHTML = [ALL, ...allCats].map((cat) => {
    const n = cat === ALL ? DEALS.length : catCount.get(cat);
    return `<button class="chip" type="button" data-cat="${cat}" aria-pressed="false">${cat} <span class="n">${n}</span></button>`;
  }).join('');

  els.offChips.innerHTML = OFFS.filter((off) => off.value !== '0').map((off) => {
    const n = DEALS.filter((deal) => deal.discount >= Number(off.value)).length;
    return `<button class="chip chip-off" type="button" data-off="${off.value}" aria-pressed="false">${off.label} <span class="n">${n}</span></button>`;
  }).join('');

  const seen = new Set();
  const sources = [];
  DEALS.forEach((deal) => {
    const key = `${deal.source}|${deal.sourceUrl}`;
    if (!seen.has(key)) {
      seen.add(key);
      sources.push({ name: deal.source, url: deal.sourceUrl });
    }
  });
  $('#source-list').innerHTML = sources
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((source) => `<li><a href="${esc(source.url)}" target="_blank" rel="noopener noreferrer">${esc(source.name)}</a></li>`)
    .join('');
}

/** Keep the pressed chip in view when the row is wider than its scroll box. */
function scrollChipIntoView(chip) {
  chip.scrollIntoView({ block: "nearest", inline: "center" });
}

function syncBar() {
  if (els.q.value !== state.q) els.q.value = state.q;
  els.store.value = state.store;
  els.sort.value = state.sort;
  els.catChips.querySelectorAll('[data-cat]').forEach((chip) => {
    const on = chip.dataset.cat === state.cat
      || (chip.dataset.cat === ALL && state.cat === ALL);
    chip.setAttribute('aria-pressed', String(on));
    if (on) scrollChipIntoView(chip);
  });
  els.offChips.querySelectorAll('[data-off]').forEach((chip) => {
    const on = chip.dataset.off === state.off;
    chip.setAttribute("aria-pressed", String(on));
    if (on) scrollChipIntoView(chip);
  });
  els.clear.hidden = activeFilters(state) === 0;
}

function announce(message) {
  els.live.textContent = message;
}

function paintBoard() {
  const visible = selectDeals(DEALS, state);
  renderBoard(els.view, state, visible, DEALS.length);
  syncBar();
  document.title = 'Receipts — Black Friday, itemised';
  announce(visible.length === DEALS.length
    ? `All ${DEALS.length} deals on the board.`
    : `${visible.length} of ${DEALS.length} deals match your cut.`);
  qc.route = 'board';
  qc.visible = visible.length;
  qc.state = { ...state };
}

function writeHash() {
  const hash = `#/${buildQuery(state)}`;
  history.replaceState(null, '', hash);
}

/* Filter wiring ------------------------------------------------------------ */

function applyFilters() {
  writeHash();
  paintBoard();
}

els.form.addEventListener('submit', (event) => {
  event.preventDefault();
  state.q = els.q.value.trim();
  applyFilters();
});

els.q.addEventListener('input', () => {
  state.q = els.q.value.trim();
  applyFilters();
});

els.catChips.addEventListener('click', (event) => {
  const chip = event.target.closest('[data-cat]');
  if (!chip) return;
  const value = chip.dataset.cat;
  state.cat = value === state.cat && value !== ALL ? ALL : value;
  applyFilters();
});

els.offChips.addEventListener('click', (event) => {
  const chip = event.target.closest('[data-off]');
  if (!chip) return;
  state.off = state.off === chip.dataset.off ? '0' : chip.dataset.off;
  applyFilters();
});

els.store.addEventListener('change', () => {
  state.store = els.store.value;
  applyFilters();
});

els.sort.addEventListener('change', () => {
  state.sort = els.sort.value;
  applyFilters();
});

els.clear.addEventListener('click', () => {
  state = { ...state, q: '', store: ALL, cat: ALL, off: '0' };
  applyFilters();
  els.q.focus();
});

document.addEventListener('keydown', (event) => {
  if (event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey) {
    const tag = document.activeElement ? document.activeElement.tagName : '';
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
    event.preventDefault();
    els.q.focus();
    els.q.select();
  }
  if (event.key === 'Escape') {
    if (document.activeElement === els.q) {
      els.q.blur();
    } else if (document.body.dataset.route !== 'board') {
      location.hash = `#/${buildQuery(state)}`;
    }
  }
});

/* Router -------------------------------------------------------------------- */

function routeInfo() {
  const raw = location.hash.replace(/^#/, '') || '/';
  if (raw.startsWith('/deal/')) {
    return { name: 'detail', id: decodeURIComponent(raw.slice('/deal/'.length)) };
  }
  if (raw === '/compare') return { name: 'compare' };
  const query = raw.includes('?') ? raw.slice(raw.indexOf('?') + 1) : '';
  return { name: 'board', params: new URLSearchParams(query) };
}

async function route() {
  const seq = ++routeSeq;
  const info = routeInfo();
  document.body.dataset.route = info.name;

  if (info.name === 'board') {
    state = readState(info.params);
    paintBoard();
    return;
  }

  window.scrollTo(0, 0);

  if (info.name === 'detail') {
    const { renderDetail } = await import('./detail.js');
    if (seq !== routeSeq) return;
    const deal = renderDetail(els.view, info.id);
    const back = els.view.querySelector('.back');
    if (back) back.href = `#/${buildQuery(state)}`;
    document.title = deal ? `${deal.title} — Receipts` : 'Receipt not found — Receipts';
    announce(deal ? `Receipt: ${deal.title} at ${deal.store}.` : 'No such receipt on the board.');
    qc.route = 'detail';
    qc.deal = info.id;
  } else {
    const { renderCompare } = await import('./compare.js');
    if (seq !== routeSeq) return;
    renderCompare(els.view);
    const back = els.view.querySelector('.back');
    if (back) back.href = `#/${buildQuery(state)}`;
    document.title = `Price check: ${GROUPS.length} products — Receipts`;
    announce(`Price check for ${GROUPS.length} products at two or more stores.`);
    qc.route = 'compare';
  }
}

/* Boot ---------------------------------------------------------------------- */

buildFurniture();
state = readState(new URLSearchParams((location.hash.split('?')[1]) || ''));
if (!location.hash || location.hash === '#') {
  history.replaceState(null, '', `#/${buildQuery(state)}`);
}
window.addEventListener('hashchange', () => { route(); });
route().finally(() => {
  requestAnimationFrame(() => requestAnimationFrame(() => { window.__ready = true; }));
});
