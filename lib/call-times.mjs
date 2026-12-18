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

export function businessDays(now = new Date(), count = 5) {
  const days = [];
  for (let offset = 0; offset < 21 && days.length < count; offset += 1) {
    const stamp = torontoStamp(now, offset);
    const label = dayLabel(stamp);
    if (label.weekday === 'Saturday' || label.weekday === 'Sunday') continue;
    days.push(label.label);
  }
  return days;
}

export function callWindows(now = new Date(), count = 5) {
  const cutoff = torontoClock(new Date(now.getTime() + 2 * 60 * 60 * 1000));
  const windows = [];
  let days = 0;
  for (let offset = 0; offset < 21 && days < count; offset += 1) {
    const stamp = torontoStamp(now, offset);
    const label = dayLabel(stamp);
    if (label.weekday === 'Saturday' || label.weekday === 'Sunday') continue;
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
