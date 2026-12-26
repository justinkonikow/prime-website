const PARTS = ['Morning', 'Afternoon', 'Evening'];
const START = { Morning: '09:00', Afternoon: '13:00', Evening: '17:00' };

function torontoStamp(now, offset) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Toronto',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const value = type => Number(parts.find(part => part.type === type)?.value);
  return new Date(Date.UTC(value('year'), value('month') - 1, value('day') + offset, 17, 0, 0));
}

function dayLabel(stamp) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Toronto',
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).formatToParts(stamp);
  const value = type => parts.find(part => part.type === type)?.value || '';
  return { weekday: value('weekday'), label: value('weekday') + ', ' + value('month') + ' ' + value('day') };
}

function stampDate(stamp) {
  const month = String(stamp.getUTCMonth() + 1).padStart(2, '0');
  const day = String(stamp.getUTCDate()).padStart(2, '0');
  return stamp.getUTCFullYear() + '-' + month + '-' + day;
}

function torontoClock(now) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Toronto',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const value = type => parts.find(part => part.type === type)?.value || '';
  let hour = value('hour');
  if (hour === '24') hour = '00';
  return { date: value('year') + '-' + value('month') + '-' + value('day'), time: hour + ':' + value('minute') };
}

function openParts(dayKey, cutoff) {
  return PARTS.filter(part => {
    if (dayKey > cutoff.date) return true;
    if (dayKey < cutoff.date) return false;
    return START[part] >= cutoff.time;
  });
}

function utcWeekday(year, month, day) {
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

function nthWeekday(year, month, weekday, n) {
  const first = utcWeekday(year, month, 1);
  return 1 + ((weekday - first + 7) % 7) + (n - 1) * 7;
}

function lastWeekdayBefore(year, month, day, weekday) {
  let cursor = day - 1;
  while (utcWeekday(year, month, cursor) !== weekday) cursor -= 1;
  return cursor;
}

export function easterSunday(year) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return { month, day };
}

function shiftDate(year, month, day, delta) {
  const stamp = new Date(Date.UTC(year, month - 1, day + delta));
  return { year: stamp.getUTCFullYear(), month: stamp.getUTCMonth() + 1, day: stamp.getUTCDate() };
}

export function ontarioHolidayName(year, month, day) {
  if (month === 1 && day === 1) return 'New Year\'s Day';
  if (month === 2 && day === nthWeekday(year, 2, 1, 3)) return 'Family Day';
  const easter = easterSunday(year);
  const goodFriday = shiftDate(year, easter.month, easter.day, -2);
  if (month === goodFriday.month && day === goodFriday.day) return 'Good Friday';
  if (month === 5 && day === lastWeekdayBefore(year, 5, 25, 1)) return 'Victoria Day';
  if (month === 7 && day === 1) return 'Canada Day';
  if (month === 8 && day === nthWeekday(year, 8, 1, 1)) return 'Civic Holiday';
  if (month === 9 && day === nthWeekday(year, 9, 1, 1)) return 'Labour Day';
  if (month === 10 && day === nthWeekday(year, 10, 1, 2)) return 'Thanksgiving Day';
  if (month === 12 && day === 24) return 'Christmas Eve';
  if (month === 12 && day === 25) return 'Christmas Day';
  if (month === 12 && day === 26) return 'Boxing Day';
  return '';
}

function stampParts(stamp) {
  return {
    year: stamp.getUTCFullYear(),
    month: stamp.getUTCMonth() + 1,
    day: stamp.getUTCDate(),
  };
}

function closedCallDay(stamp, label) {
  if (label.weekday === 'Saturday' || label.weekday === 'Sunday') return true;
  const parts = stampParts(stamp);
  return Boolean(ontarioHolidayName(parts.year, parts.month, parts.day));
}

function scanLimit(count) {
  return Math.max(60, Number(count) * 10 || 60);
}

export function businessDayChoices(now = new Date(), count = 5) {
  const days = [];
  for (let offset = 0; offset < scanLimit(count) && days.length < count; offset += 1) {
    const stamp = torontoStamp(now, offset);
    const label = dayLabel(stamp);
    if (closedCallDay(stamp, label)) continue;
    days.push({
      iso: stampDate(stamp),
      label: label.label,
      short: new Intl.DateTimeFormat('en-CA', {
        timeZone: 'America/Toronto',
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      }).format(stamp),
    });
  }
  return days;
}

export function businessDays(now = new Date(), count = 5) {
  const days = [];
  for (let offset = 0; offset < scanLimit(count) && days.length < count; offset += 1) {
    const stamp = torontoStamp(now, offset);
    const label = dayLabel(stamp);
    if (closedCallDay(stamp, label)) continue;
    days.push(label.label);
  }
  return days;
}

export function callWindows(now = new Date(), count = 5) {
  const cutoff = torontoClock(new Date(now.getTime() + 2 * 60 * 60 * 1000));
  const windows = [];
  let days = 0;
  for (let offset = 0; offset < scanLimit(count) && days < count; offset += 1) {
    const stamp = torontoStamp(now, offset);
    const label = dayLabel(stamp);
    if (closedCallDay(stamp, label)) continue;
    const parts = openParts(stampDate(stamp), cutoff);
    if (!parts.length) continue;
    days += 1;
    for (const part of parts) {
      windows.push({ day: label.label, part, value: label.label + ', ' + part });
    }
  }
  return windows;
}

export function isOpenCallChoice(value, now = new Date()) {
  const choice = String(value || '');
  return callWindows(now, 8).some(item => item.value === choice);
}

export { PARTS as CALL_PARTS };
