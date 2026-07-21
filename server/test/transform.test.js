import { test } from 'node:test';
import assert from 'node:assert/strict';

import { splitMessage, toCommit, toFileDifferences } from '../src/transform.js';

test('splitMessage separates subject from body', () => {
  assert.deepEqual(splitMessage('Just a subject'), {
    subject: 'Just a subject',
    body: '',
  });
  assert.deepEqual(
    splitMessage('Subject line\n\nBody paragraph one.\nBody line two.'),
    { subject: 'Subject line', body: 'Body paragraph one.\nBody line two.' },
  );
});

const GH_COMMIT = {
  sha: 'a1bf367b3af680b1182cc52bb77ba095764a11f9',
  commit: {
    message: 'Remove some wrappers (#14142)\n\nThis is body text.',
    author: { name: 'eseliger', email: 'e@example.com', date: '2020-10-18T10:00:00Z' },
    committer: { name: 'renovate-bot', email: 'r@example.com', date: '2020-10-19T10:00:00Z' },
  },
  author: { avatar_url: 'https://avatars.example/eseliger.png' },
  committer: { avatar_url: 'https://avatars.example/renovate.png' },
  parents: [{ sha: 'ab003b92b05f0f517a5125a2bc78cda806329017' }],
};

test('toCommit maps a GitHub commit to the Commit schema', () => {
  const commit = toCommit(GH_COMMIT);
  assert.equal(commit.oid, GH_COMMIT.sha);
  assert.equal(commit.subject, 'Remove some wrappers (#14142)');
  assert.equal(commit.body, 'This is body text.');
  assert.deepEqual(commit.parents, [{ oid: 'ab003b92b05f0f517a5125a2bc78cda806329017' }]);
  assert.equal(commit.author.name, 'eseliger');
  assert.equal(commit.author.avatarUrl, 'https://avatars.example/eseliger.png');
  assert.equal(commit.committer.name, 'renovate-bot');
});

test('toCommit tolerates a null GitHub user (unlinked email)', () => {
  const commit = toCommit({ ...GH_COMMIT, author: null });
  assert.equal(commit.author.avatarUrl, '');
  assert.equal(commit.author.name, 'eseliger');
});

test('toFileDifferences maps statuses to changeKind and nulls the right side', () => {
  const files = [
    { filename: 'a.go', status: 'added', patch: '@@ -0,0 +1 @@\n+hello' },
    { filename: 'b.go', status: 'removed', patch: '@@ -1 +0,0 @@\n-bye' },
    { filename: 'c.go', status: 'modified', patch: '@@ -1 +1 @@\n-x\n+y' },
    { filename: 'new.go', previous_filename: 'old.go', status: 'renamed', patch: '' },
  ];
  const diffs = toFileDifferences(files);

  assert.equal(diffs[0].changeKind, 'ADDED');
  assert.equal(diffs[0].baseFile, null);
  assert.deepEqual(diffs[0].headFile, { path: 'a.go' });

  assert.equal(diffs[1].changeKind, 'DELETED');
  assert.deepEqual(diffs[1].baseFile, { path: 'b.go' });
  assert.equal(diffs[1].headFile, null);

  assert.equal(diffs[2].changeKind, 'MODIFIED');

  assert.equal(diffs[3].changeKind, 'RENAMED');
  assert.deepEqual(diffs[3].baseFile, { path: 'old.go' });
  assert.deepEqual(diffs[3].headFile, { path: 'new.go' });
});
