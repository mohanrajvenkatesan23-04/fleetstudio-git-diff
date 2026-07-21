import { test } from 'node:test';
import assert from 'node:assert/strict';

import { createApp } from '../src/app.js';
import { GithubError } from '../src/github.js';

const VALID_SHA = 'a1bf367b3af680b1182cc52bb77ba095764a11f9';

const GH_COMMIT = {
  sha: VALID_SHA,
  commit: {
    message: 'Subject line\n\nBody.',
    author: { name: 'eseliger', email: 'e@x.com', date: '2020-10-18T10:00:00Z' },
    committer: { name: 'eseliger', email: 'e@x.com', date: '2020-10-18T10:00:00Z' },
  },
  author: { avatar_url: 'https://a/e.png' },
  committer: { avatar_url: 'https://a/e.png' },
  parents: [{ sha: 'ab003b92b05f0f517a5125a2bc78cda806329017' }],
  files: [{ filename: 'a.go', status: 'modified', patch: '@@ -1 +1 @@\n-x\n+y' }],
};

/** Starts the app on an ephemeral port and returns { base, close }. */
async function startApp(deps) {
  const app = createApp(deps);
  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  const { port } = server.address();
  return {
    base: `http://127.0.0.1:${port}`,
    close: () => new Promise((r) => server.close(r)),
  };
}

test('GET commit returns an array with the mapped commit', async () => {
  const { base, close } = await startApp({ fetchCommit: async () => GH_COMMIT });
  try {
    const res = await fetch(`${base}/repositories/golemfactory/clay/commits/${VALID_SHA}`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.ok(Array.isArray(body));
    assert.equal(body[0].oid, VALID_SHA);
    assert.equal(body[0].subject, 'Subject line');
  } finally {
    await close();
  }
});

test('GET diff returns CombinedFileDifference[]', async () => {
  const { base, close } = await startApp({ fetchCommit: async () => GH_COMMIT });
  try {
    const res = await fetch(`${base}/repositories/golemfactory/clay/commits/${VALID_SHA}/diff`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body[0].changeKind, 'MODIFIED');
    assert.equal(body[0].hunks[0].header, '@@ -1 +1 @@');
  } finally {
    await close();
  }
});

test('rejects an invalid SHA with 400', async () => {
  const { base, close } = await startApp({ fetchCommit: async () => GH_COMMIT });
  try {
    const res = await fetch(`${base}/repositories/o/r/commits/not-a-sha`);
    assert.equal(res.status, 400);
  } finally {
    await close();
  }
});

test('propagates a GithubError status (404) to the client', async () => {
  const { base, close } = await startApp({
    fetchCommit: async () => {
      throw new GithubError('Not found.', 404);
    },
  });
  try {
    const res = await fetch(`${base}/repositories/o/r/commits/${VALID_SHA}`);
    assert.equal(res.status, 404);
    const body = await res.json();
    assert.equal(body.error, 'Not found.');
  } finally {
    await close();
  }
});
