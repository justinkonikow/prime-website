import test from 'node:test';
import assert from 'node:assert/strict';
import {requestSoldSearch} from '../src/sold-search-request.mjs';

const stalled = signal => new Promise((resolve,reject) => {
  signal.addEventListener('abort', () => reject(new DOMException('Aborted','AbortError')), {once:true});
});

test('stalled sold request is aborted and provides a retry message', async () => {
  let signal;
  await assert.rejects(requestSoldSearch('/synthetic', {timeoutMs:10, fetchImpl:async (url, options) => {
    signal=options.signal; return stalled(signal);
  }}), /Check your connection and try again/);
  assert.equal(signal.aborted,true);
});

test('timeout also covers a stalled JSON response body', async () => {
  await assert.rejects(requestSoldSearch('/synthetic', {timeoutMs:10, fetchImpl:async (url, options) => ({json:()=>stalled(options.signal)})}), /search took too long/);
});

test('successful and denied responses remain available to existing session handling', async () => {
  for (const status of [200,401]) {
    let signal;
    const data=status===200?{listings:[]}:{error:'Session expired'};
    const result=await requestSoldSearch('/synthetic', {timeoutMs:10, fetchImpl:async (url, options) => {
      assert.equal(options.cache,'no-store');assert.equal(options.credentials,'same-origin');signal=options.signal;
      return {status,json:async()=>data};
    }});
    assert.equal(result.response.status,status);assert.deepEqual(result.data,data);
    await new Promise(resolve=>setTimeout(resolve,20));
    assert.equal(signal.aborted,false);
  }
});
