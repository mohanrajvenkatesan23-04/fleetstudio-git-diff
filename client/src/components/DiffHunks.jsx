/**
 * Classifies a diff line by its leading marker so we can colour the row and
 * split the marker from the code content (the API keeps the marker in `content`).
 */
function classify(content) {
  const marker = content.charAt(0);
  if (marker === '+') return { kind: 'add', marker: '+', text: content.slice(1) };
  if (marker === '-') return { kind: 'del', marker: '-', text: content.slice(1) };
  if (marker === '\\') return { kind: 'meta', marker: '', text: content };
  return { kind: 'context', marker: '', text: content.slice(1) || content };
}

/**
 * Renders the diff table for one file: hunk headers plus line-numbered,
 * colour-coded rows (green additions, red deletions, blue hunk headers).
 */
export default function DiffHunks({ hunks }) {
  if (!hunks || hunks.length === 0) {
    return <p className="diff-empty text-muted">No textual diff available for this file.</p>;
  }

  return (
    <table className="diff">
      <tbody>
        {hunks.map((hunk, hi) => (
          <HunkRows key={hi} hunk={hunk} />
        ))}
      </tbody>
    </table>
  );
}

function HunkRows({ hunk }) {
  return (
    <>
      <tr className="diff-row diff-row--hunk">
        <td className="diff-hunk-header" colSpan={4}>
          {hunk.header}
        </td>
      </tr>
      {hunk.lines.map((line, i) => {
        const { kind, marker, text } = classify(line.content);
        return (
          <tr key={i} className={`diff-row diff-row--${kind}`}>
            <td className="diff-ln diff-ln--base">{line.baseLineNumber ?? ''}</td>
            <td className="diff-ln diff-ln--head">{line.headLineNumber ?? ''}</td>
            <td className="diff-marker" aria-hidden="true">
              {marker}
            </td>
            <td className="diff-code">{text}</td>
          </tr>
        );
      })}
    </>
  );
}
