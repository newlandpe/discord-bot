import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isTicketOf, ticketName } from './name.js';

test('links a ticket to its author', () => {
  const name = ticketName('a'.repeat(200), '123');
  assert.ok(name.length <= 100);
  assert.equal(isTicketOf(name, '123'), true);
  assert.equal(isTicketOf(name, '23'), false);
});
