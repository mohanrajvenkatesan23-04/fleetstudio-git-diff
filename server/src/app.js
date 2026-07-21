import express from 'express';
import cors from 'cors';

import { fetchCommit, GithubError } from './github.js';
import { toCommit, toFileDifferences } from './transform.js';

const SHA_PATTERN = /^[0-9a-f]{40}$/;

/**
 * Builds the Express app. `deps.fetchCommit` is injectable so route tests can
 * run without hitting the real GitHub API.
 */
export function createApp(deps = {}) {
  const getCommit = deps.fetchCommit ?? fetchCommit;
  const app = express();

  app.use(cors());

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  // GET /repositories/{owner}/{repository}/commits/{oid}
  // Returns commit metadata as an array (per the documented schema).
  app.get('/repositories/:owner/:repository/commits/:oid', async (req, res) => {
    await handleCommitRequest(req, res, getCommit, (gh) => [toCommit(gh)]);
  });

  // GET /repositories/{owner}/{repository}/commits/{oid}/diff
  // Returns the list of changed files, each with its diff hunks.
  app.get('/repositories/:owner/:repository/commits/:oid/diff', async (req, res) => {
    await handleCommitRequest(req, res, getCommit, (gh) => toFileDifferences(gh.files));
  });

  // 404 for anything unmatched.
  app.use((_req, res) => {
    res.status(404).json({ error: 'Not found.' });
  });

  return app;
}

async function handleCommitRequest(req, res, getCommit, project) {
  const { owner, repository, oid } = req.params;

  if (!SHA_PATTERN.test(oid)) {
    res.status(400).json({
      error: 'Invalid commit id. Expected a 40-character hexadecimal SHA.',
    });
    return;
  }

  try {
    const gh = await getCommit(owner, repository, oid);
    res.json(project(gh));
  } catch (error) {
    if (error instanceof GithubError) {
      res.status(error.status).json({ error: error.message });
      return;
    }
    // Unexpected failure.
    res.status(500).json({ error: 'Internal server error.' });
  }
}
