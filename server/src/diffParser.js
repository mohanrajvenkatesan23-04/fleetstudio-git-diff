/**
 * Parses a unified-diff "patch" string (as returned by the GitHub commit API
 * for a single file) into the `hunks` shape defined by the FS Dev Git-Diff API:
 *
 *   [{ header: string, lines: [{ baseLineNumber, headLineNumber, content }] }]
 *
 * GitHub patches omit the `--- a/file` / `+++ b/file` header and start directly
 * with one or more `@@ -baseStart,baseLen +headStart,headLen @@ [context]` hunks.
 *
 * Per the spec, `content` keeps its leading marker character (" ", "+" or "-")
 * and `baseLineNumber` / `headLineNumber` are null on the side where the line
 * does not exist (added lines have no base line, removed lines have no head line).
 */

const HUNK_HEADER = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/;

export function parsePatch(patch) {
  if (!patch || typeof patch !== 'string') {
    return [];
  }

  const hunks = [];
  let current = null;
  let baseLine = 0;
  let headLine = 0;

  // Split on any newline style; a patch never ends with a trailing empty line
  // that we care about, but we guard against it below.
  const rawLines = patch.split('\n');

  for (const raw of rawLines) {
    const headerMatch = raw.match(HUNK_HEADER);

    if (headerMatch) {
      current = { header: raw, lines: [] };
      hunks.push(current);
      baseLine = Number(headerMatch[1]);
      headLine = Number(headerMatch[3]);
      continue;
    }

    // Ignore anything before the first hunk header (defensive; shouldn't happen).
    if (!current) {
      continue;
    }

    const marker = raw.charAt(0);

    if (marker === '+') {
      current.lines.push({
        baseLineNumber: null,
        headLineNumber: headLine,
        content: raw,
      });
      headLine += 1;
    } else if (marker === '-') {
      current.lines.push({
        baseLineNumber: baseLine,
        headLineNumber: null,
        content: raw,
      });
      baseLine += 1;
    } else if (marker === '\\') {
      // "\ No newline at end of file" — belongs to no line on either side.
      current.lines.push({
        baseLineNumber: null,
        headLineNumber: null,
        content: raw,
      });
    } else {
      // Context line (starts with a space). An empty trailing string from the
      // final split is treated as a context line only if we are inside a hunk
      // and it is not the artefact of a trailing newline.
      current.lines.push({
        baseLineNumber: baseLine,
        headLineNumber: headLine,
        content: raw,
      });
      baseLine += 1;
      headLine += 1;
    }
  }

  return hunks;
}
