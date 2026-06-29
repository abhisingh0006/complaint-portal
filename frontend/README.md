# RSPL Complaint Portal — Backend

A minimal REST API that replaces the `localStorage` storage in your original
`index.js` with a real server + persistent storage, so complaints are saved
on a server instead of only in one browser.

## What changed conceptually

| Before (current app)              | After (with this backend)                  |
|------------------------------------|----------------------------------------------|
| Data saved in `localStorage`       | Data saved on the server (file/db)           |
| Only visible on the same browser   | Visible from any device, any browser         |
| No real "users" — just a random id | Same model, but ready to add real auth later |
| Frontend does all the logic        | Frontend calls an API; server owns the data  |

## Files

- `server.js` — Express API server (4 endpoints: list, create, delete, update)
- `package.json` — dependencies (`express`, `cors`, `uuid`)
- `complaints.json` — auto-created on first run; acts as the "database"
- `frontend-index.js` — drop-in replacement for your existing `index.js`
  that calls the API via `fetch()` instead of `localStorage`

## Run it locally

```bash
cd backend
npm install
npm start
# Server running on http://localhost:4000
```

Then in your `index.html`, replace:
```html
<script src="index.js"></script>
```
with the new file (rename `frontend-index.js` to `index.js` in your project,
or just update the `<script>` src), and open `index.html` in a browser
(or serve it with any static file server — e.g. `npx serve .`).

Your form submissions and deletes will now go through:
- `GET    /api/complaints?userId=...&category=...`
- `POST   /api/complaints`
- `DELETE /api/complaints/:id`
- `PATCH  /api/complaints/:id` (for things like updating status later)

## API quick reference

**Create a complaint**
```
POST /api/complaints
Content-Type: application/json

{
  "title": "Box damaged",
  "company": "Ghadi",
  "category": "Product Quality",
  "description": "Arrived torn",
  "userId": "user-abc123"
}
```

**List complaints**
```
GET /api/complaints?userId=user-abc123&category=Product Quality
```

**Delete a complaint**
```
DELETE /api/complaints/<id>
```

## Upgrading storage later (recommended path)

This uses a JSON file as a "database" so you can run it with zero setup.
For a real production app, swap `readDB()`/`writeDB()` in `server.js` for:

- **SQLite** (`better-sqlite3`) — still file-based, but a real relational DB,
  good first upgrade with no external server needed.
- **PostgreSQL/MySQL** — best for production, supports multiple servers,
  proper concurrent writes, indexing, backups.
- **MongoDB** — if you prefer a document store; complaint objects map 1:1
  to documents.

The route logic (`app.get`, `app.post`, etc.) stays basically the same —
only the data-access functions change.

## Deploying so it's reachable from a real website (not just localhost)

Pick one (all have free tiers suitable for a small internal tool):

- **Render** (render.com) — easiest for a small Node API + persistent disk
- **Railway** (railway.app) — similar, very quick to deploy from GitHub
- **Fly.io** — good if you want more control
- **A VM behind your company's domain** (e.g. via Nginx reverse proxy +
  PM2 to keep the Node process alive) — common for internal tools like this

Once deployed, update `API_BASE` in the frontend `index.js` to the
deployed URL, e.g. `https://complaints-api.yourcompany.com/api`.

## Adding real authentication (next step after this)

Right now "users" are just random IDs stored in the browser — anyone can
see anyone's complaints if they know the ID. For a real internal tool, add:

1. A login endpoint (`/api/login`) checking against an employee directory
   or company SSO (e.g. Microsoft Entra ID / Google Workspace, since this
   looks like an internal RSPL tool).
2. Issue a JWT or session cookie on login.
3. Require that token on every `/api/complaints` request, and derive
   `userId` from the token server-side — never trust a `userId` sent by
   the client (the current `frontend-index.js` does for simplicity, but
   it's the first thing to fix before going to production).
