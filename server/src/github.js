/**
 * Thin wrapper around the GitHub REST API commit endpoint.
 * Uses the global `fetch` available in Node 18+.
 */

const GITHUB_API = 'https://api.github.com';

export class GithubError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'GithubError';
    this.status = status;
  }
}

function buildHeaders() {
  const headers = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    // GitHub requires a User-Agent on every request.
    'User-Agent': 'fleetstudio-git-diff',
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  return headers;
}

/**
 * Fetches a single commit (including its `files[]` with patches) from GitHub.
 * Throws a GithubError with a meaningful HTTP status on failure.
 */
export async function fetchCommit(owner, repository, oid, { fetchImpl = fetch } = {}) {
  const url = `${GITHUB_API}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(
    repository,
  )}/commits/${encodeURIComponent(oid)}`;

  let response;
  try {
    response = await fetchImpl(url, { headers: buildHeaders() });
  } catch (cause) {
    throw new GithubError(`Failed to reach GitHub: ${cause.message}`, 502);
  }

  if (response.status === 404) {
    throw new GithubError('Commit, repository or owner not found.', 404);
  }

  if (response.status === 403 || response.status === 429) {
    const remaining = response.headers.get('x-ratelimit-remaining');
    const message =
      remaining === '0'
        ? 'GitHub API rate limit exceeded. Set a GITHUB_TOKEN to raise the limit.'
        : 'GitHub API request was forbidden.';
    throw new GithubError(message, 429);
  }

  if (!response.ok) {
    throw new GithubError(`GitHub API responded with status ${response.status}.`, 502);
  }

  return response.json();
}
