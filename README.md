# Afrolink News API

Node.js + TypeScript backend assessment for a RESTful news platform with authentication, author article management, public discovery, read tracking, and daily analytics aggregation.

## Technology Choices

- **Express + TypeScript** for a small, direct REST API with strict typing.
- **PostgreSQL** as the SQL database, with repository classes isolating database access.
- **Zod** for centralized request validation.
- **JWT** for authentication, with `sub` as the user id and `role` as the RBAC claim.
- **bcryptjs** for salted password hashing without native build requirements.
- **Node test runner + Supertest** for HTTP tests while mocking the database repositories.

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create `.env` from `.env.example` and set:

   ```bash
   PORT=3000
   DATABASE_URL=postgres://postgres:postgres@localhost:5432/afrolink_news
   JWT_SECRET=replace-with-a-long-random-secret
   JWT_EXPIRES_IN=24h
   ```

3. Apply the database schema:

   ```bash
   psql "$DATABASE_URL" -f db/schema.sql
   ```

4. Run the API:

   ```bash
   npm run dev
   ```

## Scripts

- `npm run dev` starts the TypeScript server.
- `npm run build` compiles the project.
- `npm start` runs the compiled server.
- `npm test` runs HTTP tests with mocked repositories.
- `npm run process:analytics -- 2026-05-20` aggregates read logs for a GMT day.

## Main Endpoints

- `POST /auth/signup`
- `POST /auth/login`
- `POST /articles` author only
- `GET /articles` public feed with `category`, `author`, `q`, `page`, and `pageSize`
- `GET /articles/:id` public detail view with non-blocking read tracking
- `GET /articles/me` author only, includes drafts and published articles
- `PUT /articles/:id` author only, own articles only
- `DELETE /articles/:id` author only, soft deletes with `deleted_at`
- `GET /author/dashboard` author-only analytics dashboard
- `GET /health`

## Response Format

All routes use the required response envelope:

```json
{
  "Success": true,
  "Message": "Message",
  "Object": {},
  "Errors": null
}
```

Paginated routes add `PageNumber`, `PageSize`, and `TotalSize`.

## Analytics

Every successful `GET /articles/:id` returns the article immediately and records a read in the background. Logged-in users are tracked by JWT user id; guests are tracked with a hashed IP and user-agent fingerprint.

To prevent refresh spam, read tracking skips duplicate reads from the same actor for the same article within a 10-second window. The daily analytics job aggregates `read_logs` into `daily_analytics` using GMT dates and upserts totals by `(article_id, date)`.
