// Base URL of the FS Dev Git-Diff backend. Defaults to the port mandated by the
// API spec; override with VITE_API_BASE for other environments.
const API_BASE = import.meta.env.VITE_API_BASE ?? 'http://localhost:5000';

async function getJson(path) {
  const response = await fetch(`${API_BASE}${path}`);
  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;
    try {
      const body = await response.json();
      if (body?.error) message = body.error;
    } catch {
      // Response had no JSON body; keep the default message.
    }
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }
  return response.json();
}

/** Fetches commit metadata (the endpoint returns an array; we take the first). */
export async function fetchCommit(owner, repository, oid) {
  const data = await getJson(
    `/repositories/${owner}/${repository}/commits/${oid}`,
  );
  return Array.isArray(data) ? data[0] : data;
}

/** Fetches the list of changed files with their diff hunks. */
export function fetchDiff(owner, repository, oid) {
  return getJson(`/repositories/${owner}/${repository}/commits/${oid}/diff`);
}
