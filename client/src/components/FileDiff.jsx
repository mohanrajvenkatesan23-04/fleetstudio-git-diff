import { useState } from 'react';
import DiffHunks from './DiffHunks.jsx';

/**
 * The collapse chevron from the Figma design (Group 3.svg): a downward caret
 * in the code-secondary colour. It rotates to point right when collapsed.
 */
function CollapseIcon() {
  return (
    <svg
      className="file-diff__chevron"
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M6.175 9L10 12.825L13.825 9L15 10.1833L10 15.1833L5 10.1833L6.175 9Z"
        fill="#6078A9"
      />
    </svg>
  );
}

/**
 * A single collapsible file block: a header with a chevron and the file path,
 * followed by the diff table. Clicking the chevron or the path toggles the body,
 * as specified in the design annotations.
 */
export default function FileDiff({ file }) {
  const [open, setOpen] = useState(true);

  // Prefer the head (new) path; fall back to the base path for deletions.
  const path = file.headFile?.path ?? file.baseFile?.path ?? '(unknown file)';

  return (
    <section className="file-diff">
      <div className="file-diff__header">
        <button
          type="button"
          className="file-diff__toggle"
          aria-expanded={open}
          aria-label={open ? 'Collapse file' : 'Expand file'}
          onClick={() => setOpen((v) => !v)}
        >
          <span className={`file-diff__chevron-wrap ${open ? 'is-open' : 'is-closed'}`}>
            <CollapseIcon />
          </span>
          <span className="file-diff__path">{path}</span>
        </button>
      </div>

      {open ? (
        <div className="file-diff__body">
          <DiffHunks hunks={file.hunks} />
        </div>
      ) : null}
    </section>
  );
}
