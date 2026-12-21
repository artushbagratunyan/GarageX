# GarageX

**Your Car. Your Vision. Your Garage.**

A digital garage for visual customization, verified vehicle specifications, maintenance and ownership costs.

## Planned features
- My Garage: make, model, year, engine, color, vehicle image and private license plate (AM, RU, US).
- Customization Studio: preview paint, wheels and exterior changes on a vehicle image.
- Technical database: manufacturer-verified oil, coolant, capacities and service intervals.
- Maintenance and expenses: manual odometer updates, service history and reminders.
- AI assistant: source-grounded guidance.

## Wave 1

The landing page includes a vehicle gallery, four feature previews and a live API indicator. The previews describe future work. Vehicle editing, authentication, maintenance records and AI guidance are still on the roadmap.

The frontend uses Next.js App Router, TypeScript, Tailwind CSS, Framer Motion and Lucide React. The API uses Django, Django REST Framework, PostgreSQL, django-environ, django-cors-headers and drf-spectacular.

## Run locally

Start commands in the repository root. Choose one setup below. Both use the same ports and separate database storage.

| Service | Address |
| --- | --- |
| Landing page | [http://127.0.0.1:3000](http://127.0.0.1:3000) |
| API health | [http://127.0.0.1:8000/api/health/](http://127.0.0.1:8000/api/health/) |
| Local PostgreSQL | `127.0.0.1:55432` |

### Windows with native PostgreSQL

Install Python 3.14, Node.js 24 with npm, and PostgreSQL 18 including its command-line tools. These PowerShell commands work without activating a virtual environment or changing the execution policy.

Prepare the project once per checkout. Repeat the install commands after dependency changes.

```powershell
python scripts\init_env.py
python -m venv backend\.venv
backend\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
npm.cmd --prefix frontend ci
```

In the first terminal start PostgreSQL, apply migrations and run the API.

```powershell
backend\.venv\Scripts\python.exe scripts\windows_postgres.py start
backend\.venv\Scripts\python.exe backend\manage.py migrate
backend\.venv\Scripts\python.exe backend\manage.py runserver 127.0.0.1:8000
```

The helper creates a local cluster under `%LOCALAPPDATA%\GarageX\pg18` on first use and reuses it on later starts. It leaves the Windows PostgreSQL service alone. For a different installation path append `--bin "D:\PostgreSQL\18\bin"` to the helper command. To use your own PostgreSQL database instead, configure the credentials in `.env` and skip the helper. The test role needs permission to create a test database.

Start the frontend from a second terminal.

```powershell
npm.cmd --prefix frontend run dev -- --hostname 127.0.0.1
```

Stop both servers with Ctrl+C. To stop the helper's database while retaining its data, run the following command.

```powershell
backend\.venv\Scripts\python.exe scripts\windows_postgres.py stop
```

### Docker Compose

Use a running Linux container engine with Docker Compose and Python 3 for the one-time environment setup. On Windows, start Docker Desktop and confirm `docker info` reports a server. If the Linux engine is unavailable, use the native instructions above.

```sh
python scripts/init_env.py
docker compose config --quiet
docker compose up --build
```

Compose starts PostgreSQL, migrates Django after the database is healthy and serves a standalone Next.js build. The page can load while the API starts. Rebuild after code or public configuration changes. Run `docker compose down` to stop the stack and retain the database volume. This setup uses Django's development server and is for local use.

### Configuration

- `scripts/init_env.py` generates random values for `POSTGRES_PASSWORD` and `DJANGO_SECRET_KEY` in the ignored root `.env`. It leaves an existing file intact. Alternatively, copy `.env.example` to `.env` and supply both secrets yourself. Keep credentials consistent with any previously initialized database.
- Native Django reads `POSTGRES_*` or an optional PostgreSQL `DATABASE_URL` override. Compose connects to `db:5432` internally and exposes `POSTGRES_PORT` only on the host loopback interface.
- `NEXT_PUBLIC_API_BASE_URL` must be reachable from the browser and include `/api`. Restart development or rebuild the production frontend after changing it. Keep the frontend's exact origin in `CORS_ALLOWED_ORIGINS` and the API host in `DJANGO_ALLOWED_HOSTS`.
- Keep `DJANGO_DEBUG=true` confined to development. Never put secrets in public frontend settings or commit `.env`.

## Verification

With the development database running, use PowerShell from the repository root.

```powershell
npm.cmd --prefix frontend run lint
npm.cmd --prefix frontend run typecheck
npm.cmd --prefix frontend run build
Push-Location backend
.\.venv\Scripts\python.exe manage.py check
.\.venv\Scripts\python.exe manage.py makemigrations --check --dry-run
.\.venv\Scripts\python.exe manage.py migrate --check
.\.venv\Scripts\python.exe manage.py spectacular --validate --fail-on-warn
.\.venv\Scripts\python.exe manage.py test
Pop-Location
```

Use `npm.cmd --prefix frontend run start -- --hostname 127.0.0.1` after a successful build to check the production frontend with the development server stopped. For a running Compose stack, use `docker compose exec backend python manage.py test` for backend tests.

With both applications running, `Invoke-RestMethod http://127.0.0.1:8000/api/health/` should return `ok` and `GarageX API`. Open the landing page and look for **API online**. Stop Django and reload the page to see **API unavailable**. Restart Django and select **Retry API connection** to recover.

See [roadmap](docs/ROADMAP.md), [architecture](docs/ARCHITECTURE.md), [API](docs/API.md), [security](docs/SECURITY.md) and [landing page imagery](docs/ASSETS.md).
