import test from 'node:test';
import assert from 'node:assert/strict';
import { isIsoDate } from '../src/validation.js';

test('accepts valid ISO calendar dates including leap day', () => {
  assert.equal(isIsoDate('2028-02-29'), true);
  assert.equal(isIsoDate('2026-11-20'), true);
});

test('rejects impossible dates and non-ISO input', () => {
  assert.equal(isIsoDate('2027-02-29'), false);
  assert.equal(isIsoDate('2026-13-01'), false);
  assert.equal(isIsoDate('20-11-2026'), false);
  assert.equal(isIsoDate(null), false);
});
