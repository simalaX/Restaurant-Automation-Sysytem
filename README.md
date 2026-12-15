# Restaurant Platform

Next.js 14 frontend with a FastAPI backend. The backend is stored beside the frontend at `..\backend` (in `C:\Users\simal\OneDrive\Documents\backend`). It persists restaurant data in SQLite by default; PostgreSQL can be selected with `DATABASE_URL`.

## Configure

Copy the safe environment template into the backend project, then set a unique owner password and random session secret:

    Copy-Item ..\backend\.env.example ..\backend\.env
    node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

Use the printed value for `OWNER_SESSION_SECRET`. The development password must be at least 8 characters; production requires at least 12. Do not commit `..\backend\.env` or share its contents.

## Run locally

From the frontend project root, create a Python environment and install the backend dependencies:

    python -m venv .venv
    .\.venv\Scripts\Activate.ps1
    python -m pip install -r ..\backend\requirements.txt

In that terminal, start FastAPI from the frontend project root:

    python -m uvicorn backend.app.main:app --app-dir .. --reload --port 8000

In another terminal, install and start Next.js:

    npm install
    npm run dev

Open http://localhost:3000. The backend health check is http://localhost:8000/health; interactive API documentation is at http://localhost:8000/docs in development.

The Next.js app proxies data requests through `/api/backend`, forwarding the signed owner session in a server-side authorization header. Both Next.js and FastAPI load shared settings from `..\backend\.env`. Set `NEXT_PUBLIC_API_URL` and `BACKEND_API_URL` to the FastAPI origin. The former enables persistent data mode; the latter is used by server routes and should not contain credentials.

## Owner access and account settings

Press **Ctrl+Shift+A** to open the owner sign-in. On first backend startup, `OWNER_EMAIL` and `OWNER_PASSWORD` bootstrap the owner account in the database. After that, changing the owner email or password in **Dashboard → Settings** updates the database, not `..\backend\.env`. The environment values are only used again if the database is empty or replaced.

`OWNER_SESSION_SECRET` must be at least 32 characters and must be identical for Next.js and FastAPI because both validate the same eight-hour signed session. Use a strong random value in production.

## Persistent data

The local database is created at `..\backend\data\restaurant.db`, outside the frontend Git repository. It starts without sample menu items, categories, orders, customers, reviews, or QR codes. The restaurant profile is initialized with the existing `lakeside-kitchen` slug; set `RESTAURANT_NAME` and `RESTAURANT_TAGLINE` before the first run to customize its displayed identity.

To use Supabase, copy the PostgreSQL connection URI from your Supabase project's **Connect** dialog (or **Project Settings → Database**), then set `DATABASE_URL` in `..\backend\.env`. The backend accepts Supabase's `postgresql://` URI and selects the included psycopg driver automatically. For example:

    DATABASE_URL=postgresql://postgres:<database-password>@db.<project-ref>.supabase.co:5432/postgres?sslmode=require

Use the URI Supabase provides for your project; if using a pooler, use its connection string and port. Keep `DATABASE_URL` server-side only—do not prefix it with `NEXT_PUBLIC_` or expose it in browser code.

On first startup, the backend creates its tables and initializes the restaurant and owner account in Supabase. Existing records in the local SQLite database are not copied automatically; keep using SQLite to access them or migrate them separately before switching.

### SQLite backups

With the current SQLite setup, create a consistent, integrity-checked backup outside the database folder with:

    python ..\backend\scripts\backup_database.py --destination "C:\Users\simal\OneDrive\Documents\restaurant-backups" --retention-days 2

The script uses SQLite's online backup API and only removes expired files after a new backup passes its integrity check. A daily 2:00 AM Windows Task Scheduler task is configured for this development machine. It runs only while the user is logged in and catches up after a missed run when possible. Confirm that OneDrive sync is active; a synced folder is not a substitute for testing restores.

To restore, stop FastAPI, make a separate copy of the current `..\backend\data\restaurant.db`, then copy the desired verified backup to that path. Keep the recovery copy until the restored app has been checked. The script supports SQLite only. If production uses PostgreSQL/Supabase, configure and test provider-managed backups and point-in-time recovery there instead.

### Production security checks

Before building for production, set `APP_ENV=production` and set `NEXT_PUBLIC_SITE_URL` to the public `https://` URL. These settings enable HSTS in the built Next.js response headers. Terminate TLS at a trusted hosting provider or reverse proxy, and keep the FastAPI port private rather than exposing it directly to the internet. Confirm the deployed site returns the expected security headers over HTTPS.

Keep `..\backend\.env` server-side and use unique production credentials and a random `OWNER_SESSION_SECRET`; rotate any credentials that were used during development. Run dependency checks before deployment:

    npm audit
    python -m pip install pip-audit
    pip-audit -r ..\backend\requirements.txt

The local checks cannot verify deployment TLS, firewall rules, hosting access controls, or remote backup configuration; confirm those with the hosting provider.

## API capabilities

- Public guest menu, order placement, reviews, guest contact saving, and support tickets
- Owner-protected menu/category editing, including custom typed category and menu-item names, category renaming, dish photos and prices, table offers for 2, 3 or 4+ people, and item edit/delete actions
- Existing menu databases are upgraded on startup with dish/offer fields while retaining current records
- Optional menu-category starter sets plus a searchable library of selectable Kenyan restaurant categories; custom categories remain supported
- Order management, analytics, customers, and QR codes
- Owner login plus persistent email/password updates
- Health check at `GET /health`

In local frontend mode (empty `NEXT_PUBLIC_API_URL`), the UI uses empty in-memory fallback data that resets when the Next.js server restarts. Persistent mode requires FastAPI to be running.
