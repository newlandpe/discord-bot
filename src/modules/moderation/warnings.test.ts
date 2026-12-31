import assert from 'node:assert/strict';
import { test } from 'node:test';
import { WarningStore } from './warnings.js';

test('adds, lists and removes warnings', () => {
  const store = new WarningStore(':memory:');
  store.add('guild', 'user', 'mod', 'спам');
  store.add('guild', 'user', 'mod', 'флуд');
  const [latest] = store.list('guild', 'user');
  assert.equal(latest.reason, 'флуд');
  assert.equal(store.remove('guild', latest.id), true);
  assert.equal(store.remove('guild', latest.id), false);
  assert.equal(store.list('guild', 'user').length, 1);
});
