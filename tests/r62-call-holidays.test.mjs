import assert from 'node:assert/strict';
import test from 'node:test';
import { businessDays, callWindows, easterSunday, ontarioHolidayName } from '../lib/call-times.mjs';

function torontoMorning(isoDate) {
  return new Date(isoDate + 'T15:00:00Z');
}

function uniqueDays(windows) {
  return [...new Set(windows.map(item => item.day))];
}

test('Ontario holiday calendar is year-agnostic and matches known dates', () => {
  assert.equal(ontarioHolidayName(2026, 1, 1), 'New Year\'s Day');
  assert.equal(ontarioHolidayName(2027, 1, 1), 'New Year\'s Day');
  assert.equal(ontarioHolidayName(2026, 2, 16), 'Family Day');
  assert.equal(ontarioHolidayName(2027, 2, 15), 'Family Day');
  assert.deepEqual(easterSunday(2026), { month: 4, day: 5 });
  assert.deepEqual(easterSunday(2027), { month: 3, day: 28 });
  assert.equal(ontarioHolidayName(2026, 4, 3), 'Good Friday');
  assert.equal(ontarioHolidayName(2027, 3, 26), 'Good Friday');
  assert.equal(ontarioHolidayName(2026, 5, 18), 'Victoria Day');
  assert.equal(ontarioHolidayName(2027, 5, 24), 'Victoria Day');
  assert.equal(ontarioHolidayName(2026, 7, 1), 'Canada Day');
  assert.equal(ontarioHolidayName(2026, 8, 3), 'Civic Holiday');
  assert.equal(ontarioHolidayName(2026, 9, 7), 'Labour Day');
  assert.equal(ontarioHolidayName(2026, 10, 12), 'Thanksgiving Day');
  assert.equal(ontarioHolidayName(2026, 12, 24), 'Christmas Eve');
  assert.equal(ontarioHolidayName(2026, 12, 25), 'Christmas Day');
  assert.equal(ontarioHolidayName(2026, 12, 26), 'Boxing Day');
  assert.equal(ontarioHolidayName(2026, 12, 23), '');
});

test('Dec 23 skips Christmas Eve, Christmas Day, and Boxing Day and still offers five open days', () => {
  const days = businessDays(torontoMorning('2026-12-23'), 5);
  assert.deepEqual(days, [
    'Wednesday, December 23',
    'Monday, December 28',
    'Tuesday, December 29',
    'Wednesday, December 30',
    'Thursday, December 31',
  ]);
  assert.equal(days.some(day => /December 24|December 25|December 26/.test(day)), false);
  const windows = callWindows(torontoMorning('2026-12-23'), 5);
  assert.equal(uniqueDays(windows).length, 5);
  assert.equal(windows.some(item => /December 24|December 25|December 26/.test(item.day)), false);
});

test('Dec 31 skips New Year\'s Day and keeps five open call days', () => {
  const days = businessDays(torontoMorning('2026-12-31'), 5);
  assert.deepEqual(days, [
    'Thursday, December 31',
    'Monday, January 4',
    'Tuesday, January 5',
    'Wednesday, January 6',
    'Thursday, January 7',
  ]);
  assert.equal(days.some(day => /January 1/.test(day)), false);
  assert.equal(uniqueDays(callWindows(torontoMorning('2026-12-31'), 5)).length, 5);
});

test('Family Day, Good Friday, Victoria Day, Canada Day, Civic Holiday, Labour Day, and Thanksgiving stay off the picker', () => {
  const cases = [
    { start: '2026-02-13', skip: 'Monday, February 16', next: 'Tuesday, February 17' },
    { start: '2026-04-02', skip: 'Friday, April 3', next: 'Monday, April 6' },
    { start: '2027-03-25', skip: 'Friday, March 26', next: 'Monday, March 29' },
    { start: '2026-05-15', skip: 'Monday, May 18', next: 'Tuesday, May 19' },
    { start: '2026-06-30', skip: 'Wednesday, July 1', next: 'Thursday, July 2' },
    { start: '2026-07-31', skip: 'Monday, August 3', next: 'Tuesday, August 4' },
    { start: '2026-09-04', skip: 'Monday, September 7', next: 'Tuesday, September 8' },
    { start: '2026-10-09', skip: 'Monday, October 12', next: 'Tuesday, October 13' },
  ];
  for (const item of cases) {
    const days = businessDays(torontoMorning(item.start), 5);
    assert.equal(days.length, 5, item.start);
    assert.equal(days.includes(item.skip), false, item.skip);
    assert.equal(days.includes(item.next), true, item.next);
    const windows = callWindows(torontoMorning(item.start), 5);
    assert.equal(uniqueDays(windows).length, 5, item.start);
    assert.equal(windows.some(window => window.day === item.skip), false, item.skip);
  }
});

test('Toronto evening timestamps stay on the Toronto calendar date', () => {
  const lateUtc = new Date('2026-12-24T03:30:00Z');
  const days = businessDays(lateUtc, 5);
  assert.equal(days[0], 'Wednesday, December 23');
  assert.equal(days.includes('Thursday, December 24'), false);
  assert.equal(days.includes('Friday, December 25'), false);
});
