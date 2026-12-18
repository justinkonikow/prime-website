import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {
  searchQuery,
  activeRows,
  getListings,
  getListing,
} from "../lib/listings.mjs";
import { COUNTY_SCOPES } from '../lib/geography.mjs';
import { validateLead, leadEvent, acceptLead } from "../lib/leads.mjs";
const lead = {
  name: "Test Buyer",
  email: "test@example.invalid",
  message: "Synthetic local QA",
  consent: true,
  kind: "showing",
  listingId: "X12345",
  listingAddr: "Test address",
};
const active = {
  ListingKey: "X12345",
  StandardStatus: "Active",
  InternetEntireListingDisplayYN: true,
  InternetAddressDisplayYN: true,
  MlsStatus: "New",
  ExpirationDate: "2099-01-01",
};
test("filters use supported identifiers, satellite municipality and server pagination", () => {
  const q = searchQuery({
    q: "Grand Bend",
    page: 2,
    minPrice: 500000,
    beds: 3,
    asset: "residential",
  });
  assert.match(q.get("$filter"), /Lambton Shores/);
  assert.match(q.get("$filter"), /startswith\(PropertyType, 'Residential'\)/);
  assert.match(q.get("$filter"), /BedroomsTotal ge 3/);
  assert.equal(q.get("$skip"), "24");
  assert.equal(q.get("$top"), "24");
  assert.match(
    searchQuery({ q: "X12345" }).get("$filter"),
    /contains\(ListingKey/,
  );
});
test("price filters reject invalid and reversed bounds; OData literals escape apostrophes", () => {
  assert.throws(() => searchQuery({ minPrice: "abc" }));
  assert.throws(() => searchQuery({ minPrice: 600000, maxPrice: 400000 }));
  assert.match(searchQuery({ q: "O'Brien" }).get("$filter"), /O''Brien/);
});
test("inactive, sold, expired, deleted and terminated records are excluded", () => {
  const rows = [
    active,
    { ...active, StandardStatus: "Closed" },
    { ...active, MlsStatus: "Terminated" },
    { ...active, MlsStatus: "Sold" },
    { ...active, ExpirationDate: "2000-01-01" },
  ];
  assert.deepEqual(activeRows(rows), [active]);
});
test("listing lookup uses ListingKey, never unsupported ListingId in filter", async () => {
  let url;
  assert.deepEqual(
    await getListing("X12345", async (u) => {
      url = u;
      return Response.json({ value: [active] });
    }),
    active,
  );
  assert.match(decodeURIComponent(url), /ListingKey eq 'X12345'/);
  assert.doesNotMatch(url, /\+/);
  assert.equal(await getListing("invalid'identifier"), null);
  assert.equal(
    await getListing("X12345", async () => Response.json({ value: [] })),
    null,
  );
});
test("provider failure is reported, never replaced with mock listings", async () => {
  await assert.rejects(() =>
    getListings({}, async () => new Response("", { status: 503 })),
  );
  const d = await getListings({ city: "London" }, async () =>
    Response.json({ value: [active], "@odata.count": 1 }),
  );
  assert.equal(d.count, 1);
  assert.deepEqual(d.value, [active]);
});
test("lead requires name, valid email and consent", () => {
  for (const bad of [{ name: "" }, { email: "bad" }, { consent: false }])
    assert.throws(() => validateLead({ ...lead, ...bad }));
  assert.equal(
    validateLead({ ...lead, email: " TEST@Example.Invalid " }).email,
    "test@example.invalid",
  );
});
test("lead event carries context and phone to the CRM", () => {
  const e = leadEvent(validateLead({
    ...lead,
    phone: "5550000000",
    sourcePage: "/listing/X12345",
  }));
  assert.equal(e.type, "Property Inquiry");
  assert.equal(e.person.emails[0].value, lead.email);
  assert.match(e.message, /Consent to contact about this inquiry: yes/);
  assert.equal(e.property.mlsNumber, "X12345");
});
test("unconfigured delivery cannot display success", async () => {
  const r = await acceptLead(lead, { env: {} });
  assert.equal(r.status, 503);
  assert.equal(r.body.ok, false);
});
test("test mode is labelled and repeated submissions are deduplicated", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "prime-qa-"));
  try {
    let calls = 0;
    const opts = {
      env: { PRIME_TEST_MODE: "1" },
      directory: dir,
      fetcher: () => {
        calls++;
        throw Error();
      },
    };
    const a = await acceptLead(lead, opts),
      b = await acceptLead(lead, opts);
    assert.equal(a.status, 200);
    assert.equal(a.body.testOnly, true);
    assert.equal(b.body.reference, a.body.reference);
    assert.equal(b.body.duplicate, true);
    assert.equal(calls, 0);
    assert.equal((await fs.readdir(dir)).filter(name => name.endsWith('.json')).length, 1);
  } finally {
    await fs.rm(dir, { recursive: true });
  }
});

test('property detail never displays another listing if the provider ignores its key filter', async () => {
  const wrong = {ListingKey:'SYNTHETIC-WRONG',StandardStatus:'Active',MlsStatus:'Active',City:'Synthetic City',InternetEntireListingDisplayYN:true,InternetAddressDisplayYN:true};
  const expected = {...wrong,ListingKey:'SYNTHETIC-REQUESTED'};
  assert.equal(await getListing(expected.ListingKey,async()=>Response.json({value:[wrong]})),null);
  assert.deepEqual(await getListing(expected.ListingKey,async()=>Response.json({value:[wrong,expected]})),expected);
  assert.equal(await getListing(expected.ListingKey,async()=>Response.json({value:[{...expected,StandardStatus:'Closed'}]})),null);
});

test('one public inquiry cannot expose more than 100 listings across its pages', async () => {
  for (const city of ['Synthetic City', undefined]) {
    const seen = new Set();
    const provider = async url => {
      const q = new URL(url).searchParams, skip = Number(q.get('$skip')), top = Number(q.get('$top'));
      const scope = q.get('$filter');
      return Response.json({value: Array.from({length: top}, (_, i) => ({
        ListingKey: scope + '-SYNTHETIC-' + String(skip + i).padStart(4, '0'), StandardStatus: 'Active', MlsStatus: 'Active', InternetEntireListingDisplayYN:true, InternetAddressDisplayYN:true,
        City: 'Synthetic City', ModificationTimestamp: '2026-11-01T00:00:00Z'
      })), '@odata.count': 500});
    };
    for (let page = 1; page <= 5; page++) {
      const result = await getListings({city, page}, provider);
      assert.equal(result.value.length, page === 5 ? 4 : 24);
      for (const listing of result.value) seen.add(listing.ListingKey);
    }
    assert.equal(seen.size, 100);
    const beyond = await getListings({city, page: 6}, provider);
    assert.equal(beyond.page, 5);
    assert(beyond.value.every(listing => seen.has(listing.ListingKey)));
  }
});

test('page bounds agree between provider offset and returned page for scoped and broad searches', async () => {
  for (const [input, expected] of [[-5, 1], ['invalid', 1], [2.9, 2], [9999, 5]]) {
    assert.equal(searchQuery({ page: input }).get('$skip'), String((expected - 1) * 24));
    for (const city of ['London', undefined]) {
      const queries = [];
      const result = await getListings({ page: input, city }, async url => {
        queries.push(new URL(url).searchParams);
        return Response.json({ value: [], '@odata.count': 0 });
      });
      assert.equal(result.page, expected);
      if (city) assert.equal(queries[0].get('$skip'), String((expected - 1) * 24));
      else assert(queries.every(q => q.get('$skip') === '0' && q.get('$top') === String(Math.min(expected * 24, 100))));
    }
  }
});

test('malformed successful provider responses cannot masquerade as empty searches or unavailable properties', async () => {
  for (const payload of [{ error: { message: 'provider error' } }, { value: null }, { value: [null] }, { value: [{ StandardStatus: 'Active' }] }]) {
    const provider = async () => Response.json(payload);
    await assert.rejects(() => getListings({ city: 'London' }, provider), /invalid data/);
    await assert.rejects(() => getListing('X12345', provider), /invalid data/);
  }
  assert.equal((await getListings({ city: 'London' }, async () => Response.json({ value: [] }))).value.length, 0);
});

test('unusable provider counts remain unknown instead of being shown as misleading totals', async () => {
  for (const count of ['42', -1, null, 1.5]) {
    const result = await getListings({}, async () => Response.json({ value: [], '@odata.count': count }));
    assert.equal(result.count, null);
  }
  let requests = 0;
  const counted = await getListings({}, async () => { requests++; return Response.json({ value: Array.from({length:24}, (_, i) => ({...active, ListingKey: 'SYNTHETIC-' + requests + '-' + i})), '@odata.count': 42 }); });
  assert.equal(counted.count, requests * 42);
});

test('deleted city markers are excluded from both search and direct property lookup', async () => {
  const deleted = { ...active, City: 'Deleted' };
  assert.deepEqual(activeRows([active, deleted]), [active]);
  assert.equal(await getListing('X12345', async () => Response.json({ value: [deleted] })), null);
});

 test('county filters include constituent municipalities and preserve address constraints', async () => {
  for (const [county, municipalities] of Object.entries(COUNTY_SCOPES)) {
    for (const input of [{ city: county }, { q: county }]) {
      const filter = searchQuery(input).get('$filter');
      for (const name of municipalities) assert(filter.includes(`startswith(City, '${name}')`));
      assert(!filter.includes(`contains(City, '${county}')`));
    }
  }
  const filter = searchQuery({ city: 'Oxford County', q: 'Main Street', transaction: 'lease' }).get('$filter');
  assert.match(filter, /contains\(UnparsedAddress, 'Main Street'\)/);
  assert.match(filter, /TransactionType eq 'For Lease'/);
  assert.doesNotMatch(filter, /North Perth|Norfolk/);
  const filters = [];
  await getListings({}, async url => { filters.push(new URL(url).searchParams.get('$filter')); return Response.json({ value: [], '@odata.count': 0 }); });
  for (const municipalities of Object.values(COUNTY_SCOPES)) {
    for (const name of municipalities) assert.equal(filters.filter(f => f.includes(`startswith(City, '${name}')`)).length, 1);
  }
});


test('listing and address display withdrawals are excluded from search and detail', async () => {
  const permitted = {...active, InternetEntireListingDisplayYN:true, InternetAddressDisplayYN:true};
  for (const change of [
    {InternetEntireListingDisplayYN:false}, {InternetAddressDisplayYN:false},
    {InternetEntireListingDisplayYN:null}, {InternetAddressDisplayYN:undefined},
    {InternetEntireListingDisplayYN:'true'}, {InternetAddressDisplayYN:'false'},
  ]) {
    const withheld = {...permitted,...change};
    assert.deepEqual(activeRows([permitted,withheld]),[permitted]);
    const result = await getListings({city:'London'},async()=>Response.json({value:[withheld]}));
    assert.deepEqual(result.value,[]);
    assert.equal(await getListing(withheld.ListingKey,async()=>Response.json({value:[withheld]})),null);
  }
  let detailQuery;
  assert.deepEqual(await getListing(permitted.ListingKey,async url=>{detailQuery=new URL(url).searchParams;return Response.json({value:[permitted]});}),permitted);
  const query=searchQuery({city:'London'});
  for(const field of ['InternetEntireListingDisplayYN','InternetAddressDisplayYN']) {
    assert(query.get('$select').split(',').includes(field));
    assert(query.get('$filter').includes(field+' eq true'));
    assert(detailQuery.get('$filter').includes(field+' eq true'));
  }
});

test('invalid provider JSON never exposes response content through public error messages', async () => {
  const provider = async () => new Response('SYNTHETIC_PRIVATE_RESPONSE_NOT_FOR_VISITORS', {status:200});
  for (const action of [() => getListings({city:'London'}, provider), () => getListing('X12345', provider)]) {
    await assert.rejects(action, error => {
      assert.equal(error.message, 'Listings provider returned invalid data. Please try again.');
      assert(!error.message.includes('SYNTHETIC_PRIVATE'));
      return true;
    });
  }
});
