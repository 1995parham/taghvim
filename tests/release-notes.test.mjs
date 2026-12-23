// Run: node --test 'tests/*.test.mjs'
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatNotes, previousTag } from '../scripts/release-notes.mjs';

test('the previous code release is by number, and skips data releases and later tags', () => {
  const tags = ['v1.9.2', 'v1.10.0', 'v1.11.0', 'v1.9.2.39', 'v1.11.0.48', 'v2.0.0'];
  assert.equal(previousTag('v1.11.1', tags), 'v1.11.0');
  assert.equal(previousTag('v1.10.0', tags), 'v1.9.2');
  assert.equal(previousTag('v1.9.2', tags), undefined);
});

test('the notes group the commits by their prefix and leave out the release commit', () => {
  const notes = formatNotes([
    { hash: 'a1', subject: 'chore: release 1.11.2' },
    { hash: 'b2', subject: 'ci: pin the actions' },
    { hash: 'c3', subject: 'fix(data): check the data' },
    { hash: 'd4', subject: 'feat!: a converter' },
    { hash: 'e5', subject: 'No prefix' },
  ]);
  assert.equal(notes, [
    '## New', '', '- A converter (d4)', '',
    '## Fixed', '', '- Check the data (c3)', '',
    '## Other changes', '', '- Pin the actions (b2)', '- No prefix (e5)', '',
  ].join('\n'));
});
