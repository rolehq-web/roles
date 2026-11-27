# Backend API

Node.js + Express 5 + PostgreSQL.

## Run

```bash
npm install
npm run dev        # nodemon server.js, default port 5020
```

Copy `.env.example` to `.env` and fill it in. You need at least `API_KEY`, `JWT_WEB_TOKEN`, `KEY`, `IV`, and either `DATABASE_URL` or the `DB_*` values.

See [CLAUDE.md](CLAUDE.md) for the folder structure, the request flow, the helpers, and how to add an API.
