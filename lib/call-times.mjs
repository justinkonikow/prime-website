const PARTS = ['Morning', 'Afternoon', 'Evening'];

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

export function businessDays(now = new Date(), count = 5) {
  const days = [];
  for (let offset = 0; offset < 21 && days.length < count; offset += 1) {
    const stamp = torontoStamp(now, offset);
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Toronto',
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    }).formatToParts(stamp);
    const value = type => parts.find(part => part.type === type)?.value || '';
    const weekday = value('weekday');
    if (weekday === 'Saturday' || weekday === 'Sunday') continue;
    days.push(weekday + ', ' + value('month') + ' ' + value('day'));
  }
  return days;
}

export function callWindows(now = new Date(), count = 5) {
  return businessDays(now, count).flatMap(day => PARTS.map(part => ({
    day,
    part,
    value: day + ', ' + part,
  })));
}

export { PARTS as CALL_PARTS };
