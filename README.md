# Harbor View Hotel — Booking App (MVP 1.0)

A web app where **guests** search and book rooms, and **hotel staff** manage rooms and reservations. It was built with an agentic SDLC using Claude; the design trail is in [`docs/`](docs/).

## Quick start

**You need:** Node.js 22.5 or newer.

```bash
npm install                                   # installs server + client
npm run build                                 # builds the UI
SEED_ADMIN_PASSWORD='choose-a-strong-one' npm start
```

Then open <http://localhost:3001> and sign in as `admin@hotel.test` with the password you chose (minimum 10 characters).

On Windows PowerShell, set the variable first:

```powershell
$env:SEED_ADMIN_PASSWORD = 'choose-a-strong-one'
npm start
```

### Other commands

| Command | What it does |
|---|---|
| `npm run dev` | Hot-reload mode: UI on <http://localhost:5173>, API on :3001 |
| `npm test` | Runs the server tests (unit, API and concurrency) |
| `npm run seed` | Re-runs seeding (use it to create a staff account, see below) |
| `npm run build` | Builds the client for production |

## What happens on first start

- A demo hotel is created: 3 room types and 9 rooms.
- If `SEED_ADMIN_PASSWORD` is set, an admin account `admin@hotel.test` is created.
- To add a **staff** (non-admin) account, set `SEED_STAFF_EMAIL` and `SEED_STAFF_PASSWORD`, then run `npm run seed`.

## Try the payment flow

Payments are simulated. No real card data is stored or logged.

| Card number | Result |
|---|---|
| `4242 4242 4242 4242` | Payment succeeds |
| `4000 0000 0000 0002` | Payment is declined |

Confirmation emails are not sent. They are saved in the `emails` table and printed to the console.

## Configuration

> **There is no `.env` file in this project.** The server does not read one. Set variables in your shell (or your hosting platform) before starting. Do not commit secrets.

| Variable | Default | Purpose |
|---|---|---|
| `SEED_ADMIN_PASSWORD` | none | Creates the admin account on start. Min 10 characters. |
| `SEED_ADMIN_EMAIL` | `admin@hotel.test` | Admin login email |
| `SEED_STAFF_EMAIL` / `SEED_STAFF_PASSWORD` | none | Used by `npm run seed` to create a staff account |
| `PORT` | `3001` | API/web port |
| `DB_PATH` | `./data/hotel.db` | SQLite database file |
| `TRUST_PROXY` | unset | Number of reverse proxies in front of the app |
| `NODE_ENV` | unset | Set to `production` for secure cookies and HSTS |
| `GITHUB_PAT` | none | Only for Claude's GitHub MCP integration (`.mcp.json`). Set it in your own shell. Not needed to run the app. |

Business assumptions (12% exclusive tax, refund tiers, hotel time zone) live in one place: [`server/src/config.js`](server/src/config.js).

## Project layout

| Folder | Contents |
|---|---|
| `server/` | Express API with SQLite (`node:sqlite`) and its tests |
| `client/` | React + Vite single-page app |
| `docs/` | SDLC artifacts, in order: `requirements` → `architecture` → `design-review` → `impl-plan` → `review` → `verification` → `PR` |
| `.claude/` | Claude agents, instructions, skills, hooks and session state |

## Working with Claude on this repo

Run one SDLC stage per session, for example `/sdlc-step requirements`. Use `/checkpoint` to save progress to `.claude/session/STATE.md` and `/refocus` to re-anchor a session that is drifting. See [`CLAUDE.md`](CLAUDE.md) for the project rules.
