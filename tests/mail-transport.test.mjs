import test from 'node:test';
import assert from 'node:assert/strict';
import { createMailTransport } from '../lib/mail-transport.mjs';

test('existing port465 settings work without a separate secure flag, and STARTTLS remains required on587', () => {
  const implicit = createMailTransport({ SMTP_PORT: '465' });
  assert.equal(implicit.options.secure, true);
  assert.equal(implicit.options.requireTLS, false);
  const upgrade = createMailTransport({ SMTP_PORT: '587' });
  assert.equal(upgrade.options.secure, false);
  assert.equal(upgrade.options.requireTLS, true);
  assert.equal(implicit.options.socketTimeout, 15000);
  assert.throws(() => createMailTransport({ SMTP_PORT: 'not-a-port' }));
  implicit.close();
  upgrade.close();
});
