import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import test from 'node:test';
import { activeListingQuery } from '../lib/active-listings.mjs';
import { rowMatchesCity, rowMatchesQuery } from '../lib/community-search.mjs';

function filterFor(input) {
  return activeListingQuery(input).get('$filter');
}

const marys = {
  ListingKey: 'X99999999',
  ListingId: 'X99999999',
  StreetNumber: '575',
  StreetName: 'Emily',
  UnparsedAddress: '575 Emily Street',
  City: 'St. Marys',
  CityRegion: 'St. Marys',
  PostalCode: 'Z9Z 9Z9',
};

test('street number searches use StreetName and UnparsedAddress without tolower', () => {
  for (const term of ['575 Emily', '575 Emily St']) {
    const filter = filterFor({ q: term });
    assert.match(filter, /\(StreetNumber eq '575' and contains\(StreetName,'Emily'\)\)/);
    assert.doesNotMatch(filter, /contains\(UnparsedAddress/);
    assert.doesNotMatch(filter, /tolower\(/);
  }
});

test('comma and St. Marys searches require every token and both saint spellings', () => {
  for (const term of ['Emily St. Marys', 'Emily St Marys']) {
    const filter = filterFor({ q: term });
    assert.match(filter, /contains\(UnparsedAddress,'Emily'\)/);
    assert.match(filter, /contains\(City,'St\. Marys'\)/);
    assert.match(filter, /contains\(City,'St Marys'\)/);
    assert.match(filter, /contains\(PostalCode,'St\. Marys'\)/);
    assert.match(filter, /\) and \(/);
    assert.doesNotMatch(filter, /tolower\(/);
  }
  const numberedCity = filterFor({ q: '575 Emily, St. Marys' });
  assert.match(numberedCity, /contains\(City,'St\. Marys'\)/);
  assert.match(numberedCity, /contains\(City,'St Marys'\)/);
  assert.match(numberedCity, /contains\(PostalCode,'St\. Marys'\)/);
  assert.match(numberedCity, /\) and \(/);
  assert.doesNotMatch(numberedCity, /tolower\(/);
  const numbered = filterFor({ q: '575 Emily, St. Marys' });
  assert.match(numbered, /\(StreetNumber eq '575' and contains\(StreetName,'Emily'\)\)/);
  assert.match(numbered, /contains\(City,'St\. Marys'\)/);
  assert.match(numbered, /contains\(City,'St Marys'\)/);
  assert.doesNotMatch(numbered, /contains\(UnparsedAddress/);
  assert.doesNotMatch(numbered, /tolower\(/);
});

test('St Marys and St Thomas city filters match both punctuations', () => {
  for (const name of ['St Marys', 'St. Marys']) {
    const filter = filterFor({ city: name });
    assert.match(filter, /City eq 'St\. Marys'/);
    assert.match(filter, /City eq 'St Marys'/);
    assert.match(filter, /startswith\(City,'St\. Marys '\)/);
    assert.match(filter, /startswith\(City,'St Marys '\)/);
    assert.doesNotMatch(filter, /tolower\(/);
  }
  for (const name of ['St Thomas', 'St. Thomas']) {
    const filter = filterFor({ city: name });
    assert.match(filter, /City eq 'St\. Thomas'/);
    assert.match(filter, /City eq 'St Thomas'/);
    assert.match(filter, /startswith\(City,'St\. Thomas '\)/);
    assert.match(filter, /startswith\(City,'St Thomas '\)/);
    assert.doesNotMatch(filter, /tolower\(/);
  }
  const typed = filterFor({ q: 'St Marys' });
  assert.match(typed, /contains\(City,'St\. Marys'\)/);
  assert.match(typed, /contains\(City,'St Marys'\)/);
  assert.doesNotMatch(typed, /tolower\(/);
});

test('an MLS key is an exact ListingKey lookup and the select includes address fields', () => {
  const filter = filterFor({ q: 'x99999999' });
  assert.match(filter, /ListingKey eq 'X99999999'/);
  assert.doesNotMatch(filter, /tolower\(/);
  const select = activeListingQuery({}).get('$select').split(',');
  for (const field of ['StreetNumber', 'StreetName', 'PostalCode', 'CityRegion']) {
    assert.equal(select.includes(field), true, field);
  }
  const postal = filterFor({ q: 'N6G 1A1' });
  assert.match(postal, /contains\(PostalCode,'N6G 1A1'\)/);
  assert.match(postal, /contains\(PostalCode,'N6G1A1'\)/);
  assert.doesNotMatch(postal, /tolower\(/);
});

test('client matching accepts saint punctuation, every token, and the MLS key', () => {
  assert.equal(rowMatchesQuery(marys, '575 Emily'), true);
  assert.equal(rowMatchesQuery(marys, '575 Emily St'), true);
  assert.equal(rowMatchesQuery(marys, '575 Emily, St. Marys'), true);
  assert.equal(rowMatchesQuery(marys, 'Emily St. Marys'), true);
  assert.equal(rowMatchesQuery(marys, 'Emily St Marys'), true);
  assert.equal(rowMatchesQuery(marys, 'x99999999'), true);
  assert.equal(rowMatchesQuery({ ...marys, ListingKey: 'OTHERKEY1', ListingId: 'X99999999' }, 'X99999999'), true);
  const other = { ...marys, City: 'London', CityRegion: 'London', UnparsedAddress: '9 Fixture Lane', StreetNumber: '9', StreetName: 'Fixture' };
  assert.equal(rowMatchesQuery(other, '575 Emily, St. Marys'), false);
  assert.equal(rowMatchesCity(marys, 'St Marys'), true);
  assert.equal(rowMatchesCity(marys, 'St. Marys'), true);
  assert.equal(rowMatchesCity({ City: 'St. Thomas' }, 'St Thomas'), true);
  assert.equal(rowMatchesCity({ City: 'St Thomas' }, 'St. Thomas'), true);
  assert.equal(rowMatchesCity(marys, 'St Thomas'), false);
  assert.equal(rowMatchesCity({ City: 'St. Thomas' }, 'St Marys'), false);
  assert.equal(rowMatchesCity({ City: 'Lambton Shores', CityRegion: 'Grand Bend' }, 'Grand Bend'), true);
  assert.equal(rowMatchesQuery({ City: 'Lambton Shores', CityRegion: 'Grand Bend', UnparsedAddress: '9 Fixture Lane' }, 'Grand Bend'), true);
});

test('St. Marys is offered in the city list and the widen places list', async () => {
  const browser = await fs.readFile('components/ListingsBrowser.tsx', 'utf8');
  const widen = await fs.readFile('lib/search-widen.mjs', 'utf8');
  const query = await fs.readFile('lib/active-listings.mjs', 'utf8');
  assert.match(browser, /'St\. Marys'/);
  assert.match(widen, /'St\. Marys'/);
  assert.doesNotMatch(query, /tolower\(/);
  assert.doesNotMatch(browser + widen, /\u2014|\u2013/);
});
