import {test} from 'node:test';
import assert from 'node:assert/strict';
import {submitInquiry} from '../src/inquiry-request.mjs';

for (const stage of ['request', 'body']) {
  test(`stalled ${stage} ends with uncertain delivery and no replay`, async () => {
    let calls = 0;
    const fetchImpl = async (url, options) => {
      calls++;
      assert.equal(url, '/api/leads');
      const stall = () => new Promise((resolve, reject) => {
        options.signal.addEventListener('abort', () => reject(new Error('aborted')), {once: true});
      });
      return stage === 'request' ? stall() : {ok: true, json: stall};
    };
    await assert.rejects(submitInquiry({}, {fetchImpl, timeoutMs: 10}), /may already have reached PRIME/);
    assert.equal(calls, 1);
  });
}

test('preserves queued receipt without upgrading to delivered', async () => {
  const receipt = {ok: true, queued: true, reference: 'synthetic-local'};
  assert.deepEqual(await submitInquiry({}, {fetchImpl: async () => ({ok: true, json: async () => receipt})}), receipt);
});

test('malformed success cannot claim delivery', async () => {
  await assert.rejects(submitInquiry({}, {fetchImpl: async () => ({ok: true, json: async () => ({})})}), /could not confirm/);
});
