import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseDuration } from './duration.js';

test('parses durations within the Discord limit', () => {
  assert.equal(parseDuration('10m'), 600_000);
  assert.equal(parseDuration(' 2H '), 7_200_000);
  assert.equal(parseDuration('28d'), 2_419_200_000);
  for (const bad of ['', '0m', '29d', '10', '1w']) assert.equal(parseDuration(bad), null);
});
