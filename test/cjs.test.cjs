const assert = require('node:assert/strict');
const { it } = require('node:test');

const egPhone = require('../dist/cjs/index.js');

it('CommonJS build exposes the same API', () => {
  assert.deepEqual(egPhone.extractEgyptianMobiles('Call: 01012345678'), ['+201012345678']);
  assert.equal(egPhone.toE164('0101 234 5678'), '+201012345678');
  assert.equal(egPhone.toWhatsAppLink('01012345678'), 'https://wa.me/201012345678');
  assert.equal(egPhone.maskEgyptianMobile('01212345678'), '0121****678');
  assert.equal(egPhone.getOperator('01512345678').name, 'WE');
  assert.equal(egPhone.isValidEgyptianMobile('01312345678'), false);
});
