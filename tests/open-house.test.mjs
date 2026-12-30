import test from 'node:test';
import assert from 'node:assert/strict';
import { formatOpenHouseLine, formatOpenHouseWhen, listingOpenHouseLine } from '../lib/open-house.mjs';

test('open house times render in buyer-friendly Toronto time', () => {
  assert.equal(
    formatOpenHouseWhen({ date: '2027-01-10', start: '14:00', end: '16:00' }),
    'Sun, Jan 10, 2:00 to 4:00 PM',
  );
  assert.equal(
    formatOpenHouseLine([{ date: '2027-01-10', start: '14:00', end: '16:00' }]),
    'Open House Sun, Jan 10, 2:00 to 4:00 PM',
  );
  assert.equal(
    formatOpenHouseWhen({ date: '2027-01-10', start: '2027-01-10T19:00:00Z', end: '2027-01-10T21:00:00Z' }),
    'Sun, Jan 10, 2:00 to 4:00 PM',
  );
  assert.equal(listingOpenHouseLine({ openHouse: true }), 'Open House');
  assert.equal(listingOpenHouseLine({ openHouses: [{ date: '2027-01-10', start: '14:00', end: '16:00' }] }), 'Open House Sun, Jan 10, 2:00 to 4:00 PM');
  assert.doesNotMatch(formatOpenHouseLine([{ date: '2027-01-10', start: '14:00', end: '16:00' }]), /2027-01-10|14:00/);
});
