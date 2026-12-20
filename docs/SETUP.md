# Setup Guide: Database Initialisation and Token Keys

This guide shows how to boot the TaskFlow stack and verify that the database
and JWT validation key are configured correctly.

## 1. Prerequisites

- Node.js 20 or newer (developed on v22)
- npm 10 or newer

## 2. Backend environment variables

```bash
cd backend
cp .env.example .env
```

| Variable | Purpose | Example |
|---|---|---|
| `JWT_SECRET` | **Required.** Key used to sign and verify tokens (HS256). The server refuses to start without it. | output of the command below |
| `JWT_EXPIRES_IN` | Token lifetime | `2h` |
| `PORT` | API port | `5000` |
| `DB_FILE` | SQLite file path (use `:memory:` for tests) | `./data/tasks.db` |
| `CLIENT_ORIGIN` | Origin allowed by CORS | `http://localhost:5173` |

Generate a strong secret and paste it into `.env`:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Never commit `.env`; it is listed in `.gitignore`.

## 3. Database initialisation

No manual migration step is needed. On first start, `src/db.js` creates the
SQLite file and runs `CREATE TABLE IF NOT EXISTS` for `users` and `tasks`.

```bash
npm install
npm start
# ◇ injected env (5) from .env
# API listening on http://localhost:5000
```

### Connection proof

With the server running, confirm the API and database respond:

```bash
curl http://localhost:5000/api/health
# {"status":"ok"}
```

Inspect the created schema and rows (read-only):

```bash
node -e "const D=require('better-sqlite3');const db=new D('data/tasks.db',{readonly:true});
console.log(db.prepare(\"select name from sqlite_master where type='table'\").all())"
```

Expected tables: `users`, `tasks` (plus SQLite's internal `sqlite_sequence`).

Run the automated end-to-end API checks (uses an in-memory database):

```bash
npm test
# 13 PASS lines, then "All checks passed."
```

## 4. Frontend

```bash
cd ../frontend
cp .env.example .env      # VITE_API_URL=http://localhost:5000/api
npm install
npm run dev               # http://localhost:5173
```

Open http://localhost:5173. Visiting `/` while signed out redirects to `/login`.

## 5. REST API reference

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/signup` | No | Create account, returns `{ token, user }` |
| POST | `/api/auth/login` | No | Returns `{ token, user }` |
| GET | `/api/tasks` | Bearer | List the caller's tasks |
| POST | `/api/tasks` | Bearer | Create task (`title`, `description`, `dueDate`) |
| PUT | `/api/tasks/:id` | Bearer | Replace editable fields |
| PATCH | `/api/tasks/:id` | Bearer | Partial update, e.g. `{ "isCompleted": true }` |
| DELETE | `/api/tasks/:id` | Bearer | Delete; returns 204 |

Error format: `{ "error": "Descriptive message" }` with status 400, 401, 404, 409 or 500.

## 6. Security notes

- Passwords are hashed with bcrypt (10 rounds); plaintext is never stored.
- The JWT is kept in React state only (never `localStorage`), so a refresh signs the user out.
- Every task query filters by the authenticated `user_id`, so users cannot read or change each other's tasks.
- All SQL uses parameterised statements.
