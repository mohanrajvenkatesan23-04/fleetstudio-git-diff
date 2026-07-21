import { parsePatch } from './diffParser.js';

/**
 * Splits a raw git commit message into `subject` (first line) and `body`
 * (everything after the first line, with the leading blank line removed).
 */
export function splitMessage(message = '') {
  const normalized = message.replace(/\r\n/g, '\n');
  const newlineIndex = normalized.indexOf('\n');
  if (newlineIndex === -1) {
    return { subject: normalized, body: '' };
  }
  const subject = normalized.slice(0, newlineIndex);
  const body = normalized.slice(newlineIndex + 1).replace(/^\n+/, '');
  return { subject, body };
}

/**
 * Maps a GitHub commit API response to the FS Dev Git-Diff API `Commit` schema.
 * The endpoint is documented to return an array, so callers wrap this in `[]`.
 */
export function toCommit(gh) {
  const { subject, body } = splitMessage(gh.commit?.message);

  return {
    oid: gh.sha,
    subject,
    body,
    parents: (gh.parents || []).map((parent) => ({ oid: parent.sha })),
    author: toSignature(gh.commit?.author, gh.author),
    committer: toSignature(gh.commit?.committer, gh.committer),
  };
}

/**
 * The git signature (name/email/date) comes from `commit.author`, while the
 * avatar comes from the resolved GitHub user (`author`), which can be null when
 * the email is not linked to a GitHub account.
 */
function toSignature(gitSignature = {}, githubUser) {
  return {
    name: gitSignature.name ?? '',
    email: gitSignature.email ?? '',
    date: gitSignature.date ?? '',
    avatarUrl: githubUser?.avatar_url ?? '',
  };
}

const CHANGE_KIND_BY_STATUS = {
  added: 'ADDED',
  removed: 'DELETED',
  modified: 'MODIFIED',
  renamed: 'RENAMED',
  copied: 'COPIED',
  changed: 'TYPE_CHANGED',
};

/**
 * Maps the GitHub commit's `files[]` array to `CombinedFileDifference[]`.
 * `baseFile` is null for additions, `headFile` is null for deletions.
 */
export function toFileDifferences(files = []) {
  return files.map((file) => {
    const changeKind = CHANGE_KIND_BY_STATUS[file.status] ?? 'MODIFIED';
    const basePath = file.previous_filename ?? file.filename;

    return {
      changeKind,
      baseFile: changeKind === 'ADDED' ? null : { path: basePath },
      headFile: changeKind === 'DELETED' ? null : { path: file.filename },
      hunks: parsePatch(file.patch),
    };
  });
}
