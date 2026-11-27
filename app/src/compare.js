// The price check: products that two or more sources priced on the same
// morning, lined up cheapest first. Loaded only when the page is asked for.

import { GROUPS } from './data.js';
import { checkedLine, clockUTC, esc, money } from './format.js';

function offerRow(offer, low) {
  const off = offer.was ? Math.round((1 - offer.price / offer.was) * 100) : null;
  return `
  <div class="pc-row${low ? ' low' : ''}">
    <span class="pc-store">${esc(offer.store)}${low ? '<span class="low-tag">low</span>' : ''}</span>
    <span class="pc-price">${money(offer.price)}</span>
    <span class="pc-was">${offer.was ? `was ${money(offer.was)}` : 'usual price not listed'}</span>
    <span class="pc-offv">${off === null ? '—' : `−${off}%`}</span>
    <span class="pc-check">checked ${clockUTC(offer.checked)}</span>
    <a class="pc-open" href="${esc(offer.url)}" target="_blank" rel="noopener noreferrer">${offer.lookup ? 'Search ' : ''}${esc(offer.store)} →</a>
  </div>`;
}

function groupBlock(group) {
  const rows = group.offers.slice().sort((a, b) => a.price - b.price);
  const low = rows[0].price;
  const offers = rows.map((offer) => offerRow(offer, offer.price === low)).join('');
  const checked = group.offers.map((offer) => offer.checked).sort().slice(-1)[0];
  return `
  <article class="pc-group">
    <div class="pc-head">
      <div>
        <h2>${esc(group.title)}</h2>
        <p class="pc-note">${esc(group.note)}</p>
      </div>
      <span class="pc-badge">${group.offers.length} counters</span>
    </div>
    <div class="pc-offers">${offers}</div>
    <p class="pc-foot">Prices read ${checkedLine(checked)} from the sources named on each receipt. The cheapest row is marked "low" — it is the lowest price we read for that product, not a claim about its history.</p>
  </article>`;
}

export function renderCompare(view) {
  view.innerHTML = `
  <div class="detail"><a class="back" href="#/"><span aria-hidden="true">←</span> Back to the board</a></div>
  <section class="pricecheck" aria-labelledby="pc-title">
    <p class="kicker">The price check</p>
    <h1 id="pc-title">One product, several counters.</h1>
    <p class="lede">These are the products this morning's sources priced at more than one store. Every price below was read from a source on 27 November 2026, and every link was checked the same day. Where a store search stands in for a product page, the row says so.</p>
    <div class="compare-list">${GROUPS.map(groupBlock).join('')}</div>
  </section>`;
}
