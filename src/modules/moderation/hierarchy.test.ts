import assert from 'node:assert/strict';
import { test } from 'node:test';
import { outranks } from './hierarchy.js';

test('respects role hierarchy', () => {
  const mod = { id: 'mod', position: 5 };
  assert.equal(outranks(mod, { id: 'user', position: 1 }, 'owner'), true);
  assert.equal(outranks(mod, { id: 'peer', position: 5 }, 'owner'), false);
  assert.equal(outranks(mod, mod, 'owner'), false);
  assert.equal(outranks(mod, { id: 'owner', position: 0 }, 'owner'), false);
  assert.equal(outranks({ id: 'owner', position: 0 }, mod, 'owner'), true);
});
