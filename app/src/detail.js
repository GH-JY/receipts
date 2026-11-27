// One deal as a printed receipt: price strip, the arithmetic, the verdict, the
// evidence, the store door and — when the product is carried elsewhere — the
// other counters. Loaded only when a receipt is opened.

import { DEALS, GROUPS } from './data.js';
import {
  checkedLine, clockUTC, esc, money, percent, saved, stampClass, verdictBand,
} from './format.js';

function groupFor(deal) {
  return GROUPS.find((group) => group.id === deal.groupId
    || group.offers.some((offer) => offer.store === deal.store
      && offer.price === deal.price
      && offer.url === deal.url));
}

function alsoRows(deal, group) {
  const others = group.offers.filter((offer) => !(offer.store === deal.store && offer.price === deal.price));
  if (!others.length) return '';
  const rows = others.map((offer) => `
    <p class="also">
      <span>${esc(offer.store)}${offer.note ? ` <span class="m">· ${esc(offer.note)}</span>` : ''}</span>
      <span class="p">${money(offer.price)}</span>
      <span class="m">${clockUTC(offer.checked)}</span>
    </p>`).join('');
  return `
  <div class="compare-strip">
    <h3>Same product, other counters</h3>
    ${rows}
    <a class="pricecheck-link" href="#/compare">Open the full price check →</a>
  </div>`;
}

function storeCta(deal) {
  const label = deal.lookup ? `Search ${deal.store} for this model` : `Open at ${deal.store}`;
  const where = deal.lookup
    ? 'The feed named the model but gave no direct product link — this opens a store search for the exact name.'
    : `Direct product page · <b>${esc(deal.store)}</b>`;
  return `
  <a class="store-cta" href="${esc(deal.url)}" target="_blank" rel="noopener noreferrer">
    <span>
      <span class="label">${esc(label)}</span>
      <span class="where">${where}</span>
    </span>
    <span class="arrow" aria-hidden="true">→</span>
  </a>
  ${deal.lookup ? '<p class="lookup-note">Store-search link, checked 27 November 2026. Confirm the price on the store page before buying.</p>' : ''}`;
}

export function renderDetail(view, id) {
  const deal = DEALS.find((row) => row.id === id);
  if (!deal) {
    view.innerHTML = `
      <div class="detail"><section class="board">
        <div class="empty">
          <h2>No such receipt.</h2>
          <p>That number is not on today's board.</p>
          <a class="btn" href="#/">Back to the board</a>
        </div>
      </section></div>`;
    return null;
  }

  const group = groupFor(deal);
  const working = (1 - deal.price / deal.was).toFixed(4);
  view.innerHTML = `
  <article class="detail">
    <a class="back" href="#/"><span aria-hidden="true">←</span> Back to the board</a>
    <article class="receipt" aria-labelledby="deal-title">
      <header class="receipt-head">
        <div>
          <p class="receipt-no">Receipt No. ${String(deal.no).padStart(3, '0')} · ${esc(deal.store)} · ${esc(deal.category)}</p>
          <h1 id="deal-title">${esc(deal.title)}</h1>
        </div>
        <div class="stamp-big ${stampClass(deal.verdict)}" aria-label="Verdict: ${esc(deal.verdict)}">
          <span class="k">Verdict</span>
          <span class="v">${esc(deal.verdict)}</span>
          <span class="s">${percent(deal)} off</span>
        </div>
      </header>
      <p class="receipt-meta">
        <b>${esc(deal.store)}</b><span class="sep">/</span>${esc(deal.category)}
        <span class="sep">/</span>checked ${checkedLine(deal.checked)}
        <span class="sep">/</span>${esc(deal.source)}
      </p>
      <div class="price-strip">
        <span class="price-big">${money(deal.price)}</span>
        <span class="price-was">usually <s>${money(deal.was)}</s></span>
        <span class="price-off">−${percent(deal)}</span>
      </div>
      <ul class="math">
        <li><span class="label">Sale price</span><span class="val">${money(deal.price)}</span></li>
        <li><span class="label">Usual price</span><span class="val">${money(deal.was)}</span></li>
        <li class="save"><span class="label">You save</span><span class="val">${saved(deal)} <span class="note">${percent(deal)} of ${money(deal.was)}</span></span></li>
        <li><span class="label">Working</span><span class="val">1 − ${deal.price.toFixed(2)} ÷ ${deal.was.toFixed(2)} = ${working} → ${percent(deal)}</span></li>
      </ul>
      <section class="receipt-section">
        <h2>Verdict</h2>
        <p class="verdict-line"><span class="word">${esc(deal.verdict)}</span> <span class="band">— ${verdictBand(deal.verdict)}</span></p>
        <p class="evidence">${esc(deal.evidence)}</p>
        <p class="source-line">Source: ${esc(deal.source)} · <a href="${esc(deal.sourceUrl)}" target="_blank" rel="noopener noreferrer">open the feed</a> · read ${checkedLine(deal.checked)}</p>
      </section>
      ${storeCta(deal)}
      ${group ? alsoRows(deal, group) : ''}
      <footer class="receipt-foot">
        <div class="barcode" aria-hidden="true"></div>
        <p>Receipts · No. ${String(deal.no).padStart(3, '0')} · ${esc(deal.id)}<br>Prices move; the store has the last word.</p>
      </footer>
    </article>
  </article>`;
  return deal;
}
