# FS Dev Git-Diff

A full-stack web app that displays a GitHub commit and its diff for **any public
GitHub repository**, following the [FS Dev Git-Diff API spec](https://teamfleetstudio.github.io/git-diff-api-doc/)
and the provided Figma design.

- **Frontend** — React (Vite) single page at
  `http://localhost:1234/repositories/:owner/:repository/commit/:commitSHA`
- **Backend** — Node/Express API on `http://localhost:5000`, powered by the
  GitHub REST API

---

## Quick start

**Prerequisites:** Node.js **18+** (developed on Node 22) and npm.

```bash
# 1. Install all dependencies (root + both workspaces)
npm install

# 2. (Optional but recommended) add a GitHub token to avoid rate limits
cp server/.env.example server/.env   # then edit server/.env and paste a token

# 3. Start the backend and frontend together
npm start
```

Then open:

```
http://localhost:1234/repositories/golemfactory/clay/commit/a1bf367b3af680b1182cc52bb77ba095764a11f9
```

You can view **any** public commit by changing `:owner`, `:repository`, and
`:commitSHA` in the URL, e.g.:

```
http://localhost:1234/repositories/facebook/react/commit/<any-40-char-sha>
```

### GitHub token (recommended)

Without a token, GitHub allows only **60 requests/hour**. With one you get
**5,000/hour**. Create a token at <https://github.com/settings/tokens> (no scopes
are needed for public repositories), then put it in `server/.env`:

```
GITHUB_TOKEN=ghp_xxxxxxxxxxxxxxxxxxxx
```

---

## Running the pieces individually

```bash
npm run start:server   # backend only  -> http://localhost:5000
npm run start:client   # frontend only -> http://localhost:1234
```

## Tests

```bash
npm test                       # runs both suites
npm test --workspace server    # backend (node:test)
npm test --workspace client    # frontend (vitest + Testing Library)
```

---

## API

Base URL: `http://localhost:5000`

| Method | Path | Returns |
| ------ | ---- | ------- |
| `GET` | `/repositories/:owner/:repository/commits/:oid` | `Commit[]` — commit metadata |
| `GET` | `/repositories/:owner/:repository/commits/:oid/diff` | `CombinedFileDifference[]` — changed files + hunks |
| `GET` | `/health` | `{ "status": "ok" }` |

`:oid` must be a 40-character hexadecimal SHA. Invalid SHAs return `400`;
unknown owner/repo/commit returns `404`; GitHub rate-limit returns `429`.

Example:

```bash
curl http://localhost:5000/repositories/golemfactory/clay/commits/a1bf367b3af680b1182cc52bb77ba095764a11f9
curl http://localhost:5000/repositories/golemfactory/clay/commits/a1bf367b3af680b1182cc52bb77ba095764a11f9/diff
```

---

## Project structure

```
fleetstudio-git-diff/
├── package.json          # npm workspaces + orchestration scripts
├── server/               # Express backend
│   ├── src/
│   │   ├── index.js        # entrypoint (loads .env, starts server)
│   │   ├── app.js          # Express app + routes (fetchCommit injectable)
│   │   ├── github.js       # GitHub REST client + typed errors
│   │   ├── transform.js    # GitHub payload -> spec schema
│   │   └── diffParser.js   # unified-diff patch -> hunks/lines
│   └── test/               # node:test unit + route tests
└── client/               # React frontend (Vite)
    └── src/
        ├── pages/CommitPage.jsx
        ├── components/{CommitHeader,FileDiff,DiffHunks}.jsx
        ├── styles/{tokens,app}.css   # design tokens from Figma
        └── test/                     # vitest component tests
```

See [`SOLUTION.md`](./SOLUTION.md) for the architecture write-up, trade-offs, and
known limitations.
