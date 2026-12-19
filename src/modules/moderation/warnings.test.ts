import assert from 'node:assert/strict';
import { test } from 'node:test';
import { WarningStore } from './warnings.js';

test('adds, lists and removes warnings', () => {
  const store = new WarningStore(':memory:');
  store.add('user', 'mod', 'спам');
  store.add('user', 'mod', 'флуд');
  const [latest] = store.list('user');
  assert.equal(latest.reason, 'флуд');
  assert.equal(store.remove(latest.id), true);
  assert.equal(store.remove(latest.id), false);
  assert.equal(store.list('user').length, 1);
});
