// Money, percentages, dates and text escaping. The only place that decides
// how a number is printed, so the board, the receipt and the price check agree.

const USD = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const DAY = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

const CLOCK = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
  timeZone: 'UTC',
});

export function money(value) {
  return USD.format(value);
}

export function saved(deal) {
  return money(deal.was - deal.price);
}

export function percent(deal) {
  return `${deal.discount}%`;
}

export function dayUTC(iso) {
  return DAY.format(new Date(iso));
}

export function clockUTC(iso) {
  return `${CLOCK.format(new Date(iso))} UTC`;
}

export function checkedLine(iso) {
  return `${dayUTC(iso)} · ${clockUTC(iso)}`;
}

export function stampClass(verdict) {
  return verdict.toLowerCase().replace(/\s+/g, '-');
}

export function verdictBand(verdict) {
  switch (verdict) {
    case 'New low': return 'the source called it an all-time low';
    case 'Strong': return '40% off or more';
    case 'Solid': return '20 to 39% off';
    case 'Routine': return '10 to 19% off';
    default: return 'under 10% off';
  }
}

export function esc(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function count(n, one, many) {
  return `${n} ${n === 1 ? one : many}`;
}
