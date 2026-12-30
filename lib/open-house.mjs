const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function torontoParts(date) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Toronto',
    weekday: 'short',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const read = type => parts.find(part => part.type === type)?.value || '';
  return {
    weekday: read('weekday').replace('.', ''),
    year: Number(read('year')),
    month: Number(read('month')),
    day: Number(read('day')),
    hour: Number(read('hour')),
    minute: Number(read('minute')),
  };
}

function clockLabel(hour, minute) {
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 || 12;
  return { text: hour12 + ':' + String(minute).padStart(2, '0'), suffix };
}

function parseClock(value) {
  const text = String(value || '').trim();
  const match = text.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour > 23 || minute > 59) return null;
  return { hour, minute };
}

function parseInstant(value) {
  const text = String(value || '').trim();
  if (!text.includes('T')) return null;
  if (!/[zZ]|[+-]\d{2}:?\d{2}$/.test(text)) return null;
  const date = new Date(text);
  return Number.isNaN(date.getTime()) ? null : date;
}

function clockFromValue(value) {
  const text = String(value || '').trim();
  if (text.includes('T') && !/[zZ]|[+-]\d{2}:?\d{2}$/.test(text)) return parseClock(text.slice(11, 16));
  return parseClock(text);
}

function dateParts(dateText) {
  const match = String(dateText || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utc = new Date(Date.UTC(year, month - 1, day));
  if (utc.getUTCFullYear() !== year || utc.getUTCMonth() !== month - 1 || utc.getUTCDate() !== day) return null;
  return { weekday: WEEKDAYS[utc.getUTCDay()], month, day, year };
}

export function formatOpenHouseWhen(item) {
  if (!item || typeof item !== 'object') return '';
  const startInstant = parseInstant(item.start);
  const endInstant = parseInstant(item.end);
  let weekday = '';
  let month = 0;
  let day = 0;
  let start = null;
  let end = null;
  if (startInstant) {
    const parts = torontoParts(startInstant);
    weekday = parts.weekday;
    month = parts.month;
    day = parts.day;
    start = { hour: parts.hour, minute: parts.minute };
  } else {
    const parts = dateParts(item.date);
    if (!parts) return '';
    weekday = parts.weekday;
    month = parts.month;
    day = parts.day;
    start = clockFromValue(item.start);
  }
  if (endInstant) {
    const parts = torontoParts(endInstant);
    end = { hour: parts.hour, minute: parts.minute };
  } else {
    end = clockFromValue(item.end);
  }
  let label = weekday + ', ' + MONTHS[month - 1] + ' ' + day;
  if (start && end) {
    const startClock = clockLabel(start.hour, start.minute);
    const endClock = clockLabel(end.hour, end.minute);
    if (startClock.suffix === endClock.suffix) label += ', ' + startClock.text + ' to ' + endClock.text + ' ' + endClock.suffix;
    else label += ', ' + startClock.text + ' ' + startClock.suffix + ' to ' + endClock.text + ' ' + endClock.suffix;
  } else if (start) {
    const startClock = clockLabel(start.hour, start.minute);
    label += ', ' + startClock.text + ' ' + startClock.suffix;
  }
  return label;
}

export function formatOpenHouseLine(items) {
  const labels = (Array.isArray(items) ? items : []).map(formatOpenHouseWhen).filter(Boolean);
  if (!labels.length) return '';
  return 'Open House ' + labels.join(' · ');
}

export function listingOpenHouseLine(listing) {
  if (!listing || typeof listing !== 'object') return '';
  const line = formatOpenHouseLine(listing.openHouses);
  if (line) return line;
  return listing.openHouse ? 'Open House' : '';
}
