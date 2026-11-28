// The board: result count, the line that explains the current cut, and one
// ticket card per deal. Pure rendering — it never touches the URL or the data.

import { clockUTC, esc, money, percent, saved, stampClass } from './format.js';

const HEAD = `
  <div class="board-head">
    <div>
      <p class="kicker">The board · Black Friday 2026</p>
      <h1>Every deal, itemised.</h1>
    </div>
    <p class="board-count"><b id="result-count">0</b><span id="result-label">deals</span></p>
  </div>`;

function card(deal) {
  return `
  <article class="card">
    <a class="card-main" href="#/deal/${esc(deal.id)}">
      <div class="card-top">
        <span class="store">${esc(deal.store)}</span>
        <span class="cat">${esc(deal.category)}</span>
      </div>
      <h2 class="card-title">${esc(deal.title)}</h2>
      <p class="card-price">
        <span class="now">${money(deal.price)}</span>
        <span class="was">was <s>${money(deal.was)}</s></span>
        <span class="off">${percent(deal)} off</span>
      </p>
    </a>
    <div class="card-foot">
      <span class="stamp stamp-${stampClass(deal.verdict)}">${esc(deal.verdict)}</span>
      <span class="saved">save ${saved(deal)}</span>
      <a class="card-store" href="${esc(deal.url)}" target="_blank" rel="noopener noreferrer">at ${esc(deal.store)}<span class="arw" aria-hidden="true">↗</span></a>
      <span class="card-time">${clockUTC(deal.checked)}</span>
    </div>
  </article>`;
}
function statusLine(state, total, shown) {
  const bits = [];
  if (state.q) bits.push(`matching “${esc(state.q)}”`);
  if (state.cat !== 'All') bits.push(esc(state.cat));
  if (state.store !== 'All') bits.push(`at ${esc(state.store)}`);
  if (state.off !== '0') bits.push(`${esc(state.off)}% off or more`);
  if (!bits.length) return `All ${total} deals`;
  const label = bits.join(' · ');
  return `${shown} of ${total} deals · ${label}`;
}

function sortName(state) {
  return {
    best: 'best deal first',
    discount: 'biggest discount first',
    price: 'cheapest first',
    recent: 'most recently checked first',
  }[state.sort];
}

export function renderBoard(view, state, visible, total) {
  const cards = visible.map(card).join('');
  const empty = `
    <div class="empty">
      <h2>Nothing on the board matches that cut.</h2>
      <p>Try a shorter search, a different aisle, or a lower discount floor.</p>
      <a class="btn" href="#/">Show all ${total} deals</a>
    </div>`;
  view.innerHTML = `
  <section class="board" aria-labelledby="board-title">
    ${HEAD.replace('<h1>', '<h1 id="board-title">')}
    <div class="board-meta">
      <p id="filter-status">${statusLine(state, total, visible.length)}</p>
      <p>${visible.length ? `Sorted ${sortName(state)} · ` : ''}<a href="#/compare">Price check: two products, five offers →</a></p>
    </div>
    ${visible.length ? `<div class="grid">${cards}</div>` : empty}
  </section>`;

  const count = view.querySelector('#result-count');
  const label = view.querySelector('#result-label');
  count.textContent = String(visible.length);
  label.textContent = visible.length === total
    ? `deals on the board`
    : `of ${total} deals`;
}
