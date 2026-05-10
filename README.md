# Memes App

Full-stack memes application for the Walla home assignment. The backend is a NestJS API backed by MongoDB; the frontend is a Next.js App Router client using React, TypeScript, and CSS Modules.

## Prerequisites

- Node.js is pinned in `.nvmrc` and `package.json`; pnpm is pinned in
  `package.json`.
- Docker Desktop, for local MongoDB

With nvm-compatible tooling:

```bash
nvm use
corepack enable
corepack prepare pnpm@10.32.1 --activate
```

## Project Structure

```text
<repo-root>/
  client/   Next.js app
  server/   NestJS API
  docs/     API contract and supporting documentation
  scripts/  Root orchestration scripts
```

## Environment

The server requires all variables in `server/.env.example`: `PORT`,
`MONGO_URI`, `IMGFLIP_API_URL`, and `CLIENT_ORIGIN`. The client requires
`NEXT_PUBLIC_API_URL`; `API_INTERNAL_URL` is optional and falls back to
`NEXT_PUBLIC_API_URL` when omitted.

Start by copying the example files:

```bash
cp server/.env.example server/.env
cp client/.env.local.example client/.env.local
```

On Windows PowerShell:

```powershell
Copy-Item server/.env.example server/.env
Copy-Item client/.env.local.example client/.env.local
```

## Run Locally

From the project root, prepare a fresh dev environment:

```bash
pnpm setup:dev
```

This copies missing env files from the examples, installs dependencies with the lockfile, starts MongoDB, and seeds missing imgflip memes. The seed command is idempotent: rerunning it inserts missing imgflip memes without overwriting existing records. If the Imgflip request fails or returns an unexpected payload after retrying with a 10 second timeout, setup uses a checked-in local meme fixture.

To preview the setup steps without changing files or starting Docker:

```bash
pnpm setup:dev -- --dry-run
```

The same steps can still be run manually:

```bash
pnpm install --frozen-lockfile
pnpm mongo:up
pnpm seed
```

Start the API and client together:

```bash
pnpm dev
```

The API runs on `PORT` from `server/.env`; after that port is open, the client dev script reads `CLIENT_ORIGIN` from `server/.env` and starts Next.js on that port. Combined dev logs are prefixed as `[server]` and `[next]`.

MongoDB port configuration has one source of truth when using project scripts: `pnpm mongo:up` reads the port from `MONGO_URI` in `server/.env` and passes it to Docker Compose as `MONGO_HOST_PORT`. If you run `docker compose up` directly, set `MONGO_HOST_PORT` to the same port used in `MONGO_URI`.

To run each side manually:

```bash
pnpm dev:server
pnpm dev:client
```

To run a production-style preview:

```bash
pnpm start
```

This builds both apps, starts the built server, waits for the server port to open, and then starts the built Next.js app in one terminal.

Available root commands:

| Command             | What it does                                                    |
| ------------------- | --------------------------------------------------------------- |
| `pnpm mongo:up`     | Starts MongoDB with Docker Compose.                             |
| `pnpm mongo:down`   | Stops the Docker Compose stack.                                 |
| `pnpm mongo:clear`  | Drops the application database inside the running container.    |
| `pnpm seed`         | Seeds memes into MongoDB (idempotent; safe to rerun).            |
| `pnpm setup:dev`    | Prepares env files, dependencies, MongoDB, and seed.            |
| `pnpm dev`          | Starts server and client dev processes together.                |
| `pnpm dev:server`   | Starts only the NestJS API.                                     |
| `pnpm dev:client`   | Starts only the Next.js client.                                 |
| `pnpm start`        | Builds and starts a production-style preview.                   |
| `pnpm format`       | Formats workspace files with Prettier.                          |
| `pnpm format:check` | Checks workspace formatting without changing files.             |
| `pnpm verify`       | Runs lint, typecheck, unit tests, and builds for the workspace. |
| `pnpm test:e2e`     | Starts Docker MongoDB and runs the server e2e suite.            |
| `pnpm clearPorts`   | Frees the configured client and API ports; MongoDB is left up.  |

Open the client origin defined by `CLIENT_ORIGIN`. Browser-side API calls use `NEXT_PUBLIC_API_URL`; Server Component API calls use `API_INTERNAL_URL`, which can point at an internal network address in deployed environments.

## Security Model

This project is scoped as a local home-assignment application. `PATCH /api/memes` is intentionally unauthenticated so the reviewer can edit meme names without creating accounts or tokens. The API still validates and trims input, restricts CORS to `CLIENT_ORIGIN`, applies Helmet headers, and rate-limits requests, but it should not be exposed as a public production API without adding authentication and authorization around write operations.

Production gaps intentionally left out of scope:

- Authentication for write operations.
- Per-user authorization and ownership checks.
- Audit logging for meme edits.
- Rate limits keyed by authenticated user, not only request source.
- CSRF protection and credential policy if cookie-based sessions are added.

## API Examples

The full request and response contract is documented in [`docs/api-contract.md`](docs/api-contract.md).

Fetch the first page:

```bash
curl "http://localhost:3001/api/memes?limit=10"
```

Fetch the next cursor page or search on the server:

```bash
curl "http://localhost:3001/api/memes?cursor=<nextCursor-from-api-response>&limit=10"
curl "http://localhost:3001/api/memes?search=drake&limit=10"
```

Update a meme name (the meme is identified by `url` in the body):

```bash
curl -X PATCH "http://localhost:3001/api/memes" \
  -H "Content-Type: application/json" \
  -d '{"url":"https://i.imgflip.com/30b1gx.jpg","name":"New meme name"}'
```

## Verification

```bash
pnpm verify
pnpm test:e2e -- --runInBand
```

The root `pnpm test:e2e` command starts the Docker MongoDB service before running the server e2e suite. Docker must be running; if you run the server e2e script directly, start MongoDB first with `pnpm mongo:up`.

The client uses CSS Modules only. No external CSS or UI package is required.
