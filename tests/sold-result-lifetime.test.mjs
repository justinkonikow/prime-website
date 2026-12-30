import test from 'node:test';
import assert from 'node:assert/strict';
import {watchSoldResultLifetime,SOLD_RESULT_MAX_AGE_MS} from '../src/sold-result-lifetime.mjs';

function fixture() {
  const target = new EventTarget();
  let time = 1000000, callback, cleared = 0, expired = 0;
  const dispose = watchSoldResultLifetime(() => expired++, {target,now:()=>time,
    setTimer:(fn,delay)=>{assert.equal(delay,SOLD_RESULT_MAX_AGE_MS);callback=fn;return 1;},
    clearTimer:()=>cleared++});
  return {target,dispose,advance:ms=>time+=ms,fire:()=>callback(),get expired(){return expired;},get cleared(){return cleared;}};
}
test('open protected results expire once; returning from suspended tab catches delayed timers',()=>{
  for (const event of ['focus','pageshow','visibilitychange','timer']) {
    const f=fixture();f.advance(SOLD_RESULT_MAX_AGE_MS-1);
    f.target.dispatchEvent(new Event('focus'));assert.equal(f.expired,0);
    f.advance(1);
    if(event==='timer')f.fire();else f.target.dispatchEvent(new Event(event));
    assert.equal(f.expired,1);assert.equal(f.cleared,1);
    f.fire();f.target.dispatchEvent(new Event('focus'));assert.equal(f.expired,1);
  }
});
test('replaced/unmounted results cancel expiry; clock reversal clears uncertain-age results',()=>{
  const replaced=fixture();replaced.dispose();replaced.advance(SOLD_RESULT_MAX_AGE_MS);
  replaced.fire();replaced.target.dispatchEvent(new Event('focus'));assert.equal(replaced.expired,0);
  const rollback=fixture();rollback.advance(-1);rollback.target.dispatchEvent(new Event('pageshow'));
  assert.equal(rollback.expired,1);
});
