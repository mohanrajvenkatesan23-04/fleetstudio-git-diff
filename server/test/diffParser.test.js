import { test } from 'node:test';
import assert from 'node:assert/strict';

import { parsePatch } from '../src/diffParser.js';

test('returns an empty array for missing or binary patches', () => {
  assert.deepEqual(parsePatch(undefined), []);
  assert.deepEqual(parsePatch(null), []);
  assert.deepEqual(parsePatch(''), []);
});

test('parses a single hunk with context, additions and deletions', () => {
  const patch = [
    '@@ -5,7 +5,7 @@ import {',
    ' "database/sql"',
    '-"github.com/keegancsmith/sqlf"',
    '+"github.com/keegancsmith/sqlf2"',
    ' "github.com/sourcegraph/sourcegraph/internal/db/basestore"',
  ].join('\n');

  const hunks = parsePatch(patch);
  assert.equal(hunks.length, 1);
  assert.equal(hunks[0].header, '@@ -5,7 +5,7 @@ import {');

  assert.deepEqual(hunks[0].lines, [
    { baseLineNumber: 5, headLineNumber: 5, content: ' "database/sql"' },
    { baseLineNumber: 6, headLineNumber: null, content: '-"github.com/keegancsmith/sqlf"' },
    { baseLineNumber: null, headLineNumber: 6, content: '+"github.com/keegancsmith/sqlf2"' },
    {
      baseLineNumber: 7,
      headLineNumber: 7,
      content: ' "github.com/sourcegraph/sourcegraph/internal/db/basestore"',
    },
  ]);
});

test('tracks line numbers independently across multiple hunks', () => {
  const patch = [
    '@@ -1,2 +1,2 @@',
    '-old-a',
    '+new-a',
    ' shared',
    '@@ -37,2 +37,2 @@ func scanIndexes() {',
    '-if queriErr != nil {',
    '+if qerror != nil {',
  ].join('\n');

  const hunks = parsePatch(patch);
  assert.equal(hunks.length, 2);

  // Second hunk restarts numbering from the new header (37).
  assert.equal(hunks[1].lines[0].baseLineNumber, 37);
  assert.equal(hunks[1].lines[0].headLineNumber, null);
  assert.equal(hunks[1].lines[1].baseLineNumber, null);
  assert.equal(hunks[1].lines[1].headLineNumber, 37);
});

test('handles the "no newline at end of file" marker', () => {
  const patch = ['@@ -1 +1 @@', '-a', '+b', '\\ No newline at end of file'].join('\n');
  const hunks = parsePatch(patch);
  const last = hunks[0].lines.at(-1);
  assert.equal(last.baseLineNumber, null);
  assert.equal(last.headLineNumber, null);
  assert.equal(last.content, '\\ No newline at end of file');
});
