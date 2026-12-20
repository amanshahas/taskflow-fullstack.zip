# TaskFlow: Full-Stack Task Manager

React (Vite) frontend with an Express + SQLite REST API secured by JSON Web Tokens.

```
/backend    Express API, SQLite schema, JWT auth, validation, smoke tests
/frontend   React single-page app (login/signup, protected dashboard, task CRUD)
/docs       Setup guide and screenshots
```

**Quick start:** see [docs/SETUP.md](docs/SETUP.md). In short:

```bash
cd backend  && cp .env.example .env && npm install && npm start
cd frontend && cp .env.example .env && npm install && npm run dev
```

## Features

- Signup/login with JWT; token sent as `Authorization: Bearer <token>` on every API call
- Protected dashboard route; signed-out users redirect to `/login`
- Create, edit, complete and delete tasks (title, description, due date)
- Delete removes the card only after the server returns 204
- Loading skeletons and non-blocking toast notifications for API errors
- Server and client validation; accessible labelled forms with ARIA live regions
