import { relativeTime } from '../utils/relativeTime.js';

/**
 * Renders the commit metadata block: avatar, subject, author line, body, and
 * the right-aligned committer / commit / parent details.
 */
export default function CommitHeader({ commit }) {
  const { author, committer, subject, body, oid, parents = [] } = commit;

  // "Committed by ..." is only shown when the committer differs from the author
  // (either a different person or a different date), per the design annotation.
  const committerDiffers =
    committer &&
    (committer.name !== author?.name || committer.date !== author?.date);

  return (
    <header className="commit-header">
      <div className="commit-header__left">
        {author?.avatarUrl ? (
          <img
            className="commit-header__avatar"
            src={author.avatarUrl}
            alt={`${author.name} avatar`}
          />
        ) : (
          <div className="commit-header__avatar commit-header__avatar--fallback" aria-hidden="true">
            {(author?.name || '?').charAt(0).toUpperCase()}
          </div>
        )}

        <div className="commit-header__main">
          <h1 className="commit-header__subject">{subject}</h1>

          <p className="commit-header__byline">
            Authored by <strong>{author?.name}</strong>{' '}
            <span className="text-muted">{relativeTime(author?.date)}</span>
          </p>

          {body ? <p className="commit-header__body">{body}</p> : null}
        </div>
      </div>

      <div className="commit-header__meta">
        {committerDiffers ? (
          <p className="commit-header__committed text-muted">
            Committed by <strong>{committer.name}</strong> {relativeTime(committer.date)}
          </p>
        ) : null}

        <p className="commit-header__ref">
          <span className="text-muted">Commit </span>
          <span className="sha sha--commit">{oid}</span>
        </p>

        {parents[0] ? (
          <p className="commit-header__ref">
            <span className="text-muted">Parent </span>
            <a className="sha sha--parent" href={`#${parents[0].oid}`}>
              {parents[0].oid}
            </a>
          </p>
        ) : null}
      </div>
    </header>
  );
}
