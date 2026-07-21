# SOLUTION

This document explains the **what, how, and why** behind the solution — the
architecture, the technology choices, deliberate deviations, and the trade-offs
I made. It is organised as: overview → key decisions → known limitations →
what I'd add with more time.

---

## 1. Overview

The app renders a single page — a GitHub commit with its diff — for any public
repository, at:

```
http://localhost:1234/repositories/:owner/:repository/commit/:commitSHA
```

It is a **monorepo with two npm workspaces**:

- **`server/`** — an Express API that mirrors the documented FS Dev Git-Diff
  schema and is powered by the GitHub REST API.
- **`client/`** — a React (Vite) SPA that consumes that API and renders the page
  to match the Figma design.

A single `npm install` at the root installs both, and `npm start` runs both
concurrently.

---

## 2. Key decisions (what / how / why)

### 2.1 A backend that adapts GitHub → the documented schema

**What.** The backend exposes exactly the two routes from the API doc and
returns exactly the documented shapes (`Commit[]`, `CombinedFileDifference[]`).

**How.** `github.js` fetches the commit from
`GET /repos/{owner}/{repo}/commits/{sha}` (a single call already includes the
commit metadata, parents, resolved GitHub users for avatars, and every file's
`patch`). `transform.js` then maps that payload to the spec, and `diffParser.js`
converts each file's unified-diff `patch` string into the `hunks[]`/`lines[]`
structure.

**Why.** The design page needs data in the *documented* shape, not GitHub's
shape. Putting the adapter on the server (a) keeps the frontend dumb and
declarative, (b) means the GitHub token never reaches the browser, and (c) makes
the contract independently testable. One GitHub call per page load (metadata +
diff share the same upstream response conceptually) keeps us well within rate
limits — the diff route re-fetches the same endpoint, which is simple and, with
GitHub's caching + an optional token, perfectly adequate here.

### 2.2 The diff parser is the heart of the backend

**What.** A focused module that turns a git patch into line-numbered,
side-aware hunks.

**How.** It reads each `@@ -baseStart,len +headStart,len @@` header to seed the
base/head line counters, then walks the body: a leading space is a context line
(advances both counters), `-` is a deletion (advances base, `headLineNumber:
null`), `+` is an addition (advances head, `baseLineNumber: null`). The marker
character is intentionally **kept** inside `content`, exactly as the schema
specifies. The `\ No newline at end of file` marker is handled as a line
belonging to neither side.

**Why.** Correct independent line numbering on each side is what makes a diff
readable, and it's the part most likely to have off-by-one bugs — so it's pure,
dependency-free, and covered by unit tests (context/add/delete, multi-hunk
renumbering, the no-newline edge case).

### 2.3 Design tokens extracted verbatim from Figma

**What.** Every colour, font, and size from the design lives in
`client/src/styles/tokens.css` as CSS custom properties (e.g.
`--color-code-secondary: #6078a9`, added-row `#D8FFCB`, hunk-header `#F8FBFF`,
Courier New for monospace, Arial 14/20 for body).

**Why.** Pixel-matching a design is far more reliable when the exact spec values
are named once and referenced everywhere, rather than sprinkled as magic numbers.
It also makes the styling auditable against the Figma annotations at a glance.

### 2.4 The diff is a real table

**What.** Each file renders as a `<table>`: two line-number gutter columns, a
marker column, and the code column; hunk headers span all columns.

**Why.** Diffs are tabular data (two independent line-number axes aligned to
code). A table gives correct vertical alignment for free, lets a whole row take
the add/delete background colour, and keeps line numbers non-selectable
(`user-select: none`) so copy-paste yields clean code — matching how GitHub and
the design behave.

### 2.5 Collapsible files, driven by the design annotation

**What.** Clicking the chevron **or** the file path collapses/expands that
file's diff (the Figma note: *"Clicking the file path or chevron should
collapse/expand the code block"*). Implemented with local `useState`, defaulting
to open.

**Why.** It's an explicit requirement in the design, and local state is the
right scope — each file's open/closed state is independent and ephemeral.

### 2.6 Conditional "Committed by" line

**What.** The `Committed by <name> <time>` line only appears when the committer
differs from the author (by name or date).

**Why.** Another explicit design annotation (*"Only shown if different from
author/author date"*). For the example commit, author == committer, so the line
is correctly hidden — verified in the rendered output and in a unit test.

### 2.7 Testable Express app via dependency injection

**What.** `createApp({ fetchCommit })` accepts an injectable GitHub fetcher.

**Why.** Route tests can assert status codes and response shapes (200 array,
400 on bad SHA, 404 propagation) **without** network calls or hitting GitHub's
rate limit — fast, deterministic tests.

---

## 3. Technology choices

| Choice | Why | Trade-off considered |
| --- | --- | --- |
| **React + Vite** | Fast dev server, trivial build, meets the `localhost:1234` requirement via `strictPort`. | Next.js would fuse front/back, but the spec calls for a *separate* documented backend, so a clean split is truer to the brief. |
| **Express** | Minimal, universally understood, matches the spec's `localhost:5000`. | Fastify is faster, but Express's ubiquity aids reviewability. |
| **Native `fetch`** (Node 18+) | No HTTP-client dependency needed. | Octokit gives typed helpers, but it's heavy for two endpoints. |
| **`node:test`** (backend) | Zero-dependency test runner built into Node. | — |
| **Vitest + Testing Library** (frontend) | First-class Vite integration, jsdom, user-centric assertions. | — |
| **npm workspaces** | One `npm install`, one `npm start`; clean packaging with `npm pack`. | — |
| **CORS on the server** | Lets the SPA call the API cross-port in dev. | Fine for a local exercise; in prod I'd serve the built SPA from the same origin. |

---

## 4. Known limitations & trade-offs

1. **Two GitHub calls per page.** The commit and diff routes each call the same
   GitHub endpoint. I kept the routes independent to match the documented API
   surface exactly. With more time I'd add a short-lived server cache keyed by
   `owner/repo/sha` so the second route reuses the first response.
2. **Large diffs / binary files.** GitHub omits `patch` for very large files and
   binaries. The app degrades gracefully ("No textual diff available for this
   file.") rather than failing, but it does not yet render binary/renamed-only
   summaries specially.
3. **Rate limiting.** Unauthenticated GitHub is 60 req/hour. The app surfaces a
   clear `429` message telling the user to set a `GITHUB_TOKEN`, but there's no
   client-side backoff/retry UI.
4. **No syntax highlighting.** The design shows plain monospace code (no
   language coloring), so I matched it. Adding highlighting would be a
   deliberate deviation, so I left it out.
5. **Parent is a placeholder link.** The design shows the parent SHA as a link;
   since only the commit page exists (per the brief — "You do not need to
   implement any other pages"), it links to `#<sha>` rather than navigating.
6. **`Commit` endpoint returns an array.** The documented schema says the
   metadata endpoint returns `Commit[]`. That's unusual for a single commit, but
   I followed the spec exactly and wrap the commit in an array; the client reads
   the first element.

---

## 5. What I'd add with more time

- **Server-side cache** (LRU / in-memory TTL) keyed by `owner/repo/sha` to
  collapse the two GitHub calls into one upstream fetch and speed up reloads.
- **Split (side-by-side) vs. unified diff toggle**, plus per-file
  additions/deletions counts in the file header.
- **Syntax highlighting** (e.g. Shiki/Prism), gated so it stays faithful to the
  design by default.
- **End-to-end test** (Playwright) that loads the example commit and asserts the
  rendered header + at least one add/delete row — I verified this manually with a
  headless-Chrome screenshot during development.
- **Error boundaries + retry button** on the client, and exponential backoff on
  `429`.
- **Dockerfile / docker-compose** for one-command, environment-independent runs.
- **TypeScript** across both workspaces for a typed API contract shared between
  client and server.

---

## 6. How I verified it

- **Unit tests**: diff parser (context/add/delete, multi-hunk renumbering,
  no-newline edge case), transforms (message split, status→changeKind, null-side
  handling, null GitHub user), and Express routes (200 array shape, 400 bad SHA,
  404 propagation). 12 backend tests.
- **Component tests**: `CommitHeader` (subject/author/SHAs, conditional
  "Committed by"), `DiffHunks` (header, add/delete/context row classes, empty
  state), and relative-time formatting. 9 frontend tests.
- **Manual/visual**: ran the full stack against the **real** GitHub API for the
  example commit `golemfactory/clay@a1bf367b…`, captured a headless-Chrome
  screenshot, and compared it against the Figma design (colours, typography,
  gutter layout, add/delete backgrounds, hunk headers) — plus a mobile-width
  capture to confirm the responsive layout.
