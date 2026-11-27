// The state of the board as it lives in the URL: the search text, the store,
// the aisle, the discount floor and the sort. Parsing, filtering and sorting
// all happen here so the router only has to hand the result to the board.

export const SORTS = [
  { id: 'best', label: 'Best deal' },
  { id: 'discount', label: 'Biggest discount' },
  { id: 'price', label: 'Price: low to high' },
  { id: 'recent', label: 'Recently checked' },
];

export const OFFS = [
  { value: '0', label: 'Any discount' },
  { value: '20', label: '20%+' },
  { value: '30', label: '30%+' },
  { value: '40', label: '40%+' },
];

export const ALL = 'All';

export function readState(params) {
  const sort = params.get('sort');
  return {
    q: (params.get('q') || '').trim(),
    store: params.get('store') || ALL,
    cat: params.get('cat') || ALL,
    off: OFFS.some((o) => o.value === params.get('off')) && params.get('off') !== '0'
      ? params.get('off')
      : '0',
    sort: SORTS.some((s) => s.id === sort) ? sort : 'best',
  };
}

export function buildQuery(state) {
  const params = new URLSearchParams();
  if (state.q) params.set('q', state.q);
  if (state.store !== ALL) params.set('store', state.store);
  if (state.cat !== ALL) params.set('cat', state.cat);
  if (state.off !== '0') params.set('off', state.off);
  if (state.sort !== 'best') params.set('sort', state.sort);
  const query = params.toString();
  return query ? `?${query}` : '';
}

export function activeFilters(state) {
  let n = 0;
  if (state.q) n += 1;
  if (state.store !== ALL) n += 1;
  if (state.cat !== ALL) n += 1;
  if (state.off !== '0') n += 1;
  return n;
}

export function matches(deal, state) {
  if (state.store !== ALL && deal.store !== state.store) return false;
  if (state.cat !== ALL && deal.category !== state.cat) return false;
  if (state.off !== '0' && deal.discount < Number(state.off)) return false;
  const tokens = state.q.toLowerCase().split(/\s+/).filter(Boolean);
  if (tokens.length) {
    const hay = `${deal.title} ${deal.store} ${deal.category}`.toLowerCase();
    if (!tokens.every((token) => hay.includes(token))) return false;
  }
  return true;
}

export function selectDeals(deals, state) {
  return sortDeals(deals.filter((deal) => matches(deal, state)), state.sort);
}

export function sortDeals(deals, sort) {
  const rows = deals.slice();
  const byTitle = (a, b) => a.title.localeCompare(b.title);
  switch (sort) {
    case 'discount':
      rows.sort((a, b) => b.discount - a.discount
        || (b.was - b.price) - (a.was - a.price)
        || byTitle(a, b));
      break;
    case 'price':
      rows.sort((a, b) => a.price - b.price || byTitle(a, b));
      break;
    case 'recent':
      rows.sort((a, b) => b.checked.localeCompare(a.checked) || byTitle(a, b));
      break;
    default:
      rows.sort((a, b) => (b.was - b.price) - (a.was - a.price)
        || b.discount - a.discount
        || byTitle(a, b));
  }
  return rows;
}

export function categories(deals) {
  return Array.from(new Set(deals.map((deal) => deal.category))).sort((a, b) => a.localeCompare(b));
}

export function stores(deals) {
  return Array.from(new Set(deals.map((deal) => deal.store))).sort((a, b) => a.localeCompare(b));
}
