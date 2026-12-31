# GarageX

**Your Car. Your Vision. Your Garage.**

A digital garage for visual customization, verified vehicle specifications, maintenance and ownership costs.

## Wave 5.6 studio preview

See the [exterior integration report](docs/wave5-6-quality-progress.md) for E39, W124, S600 LWB and C190 revisions. The shared catalog keeps the original W211 study. A separate local restoration is under rights review.

The BMW M4 G82 is the visual benchmark. After the model loads, **2D image** freezes the current view with its paint, finish, graphics and confirmed plates. **3D view** restores the orbit. Only **Save customization** persists paint. If WebGL or the asset fails, GarageX can still show the original transparent preview. Private snapshots stay in the active page's memory. See the [visual review](docs/vehicle-visual-qa.md).

Search by manufacturer, model, generation or technical details. Prefix matches rank first. The FK8 Civic, BRZ and GR86 cards have variant selectors. Choose the year, engine and transmission before selecting the card. The W124 and R8 are labeled unfinished. The original studies remain prototypes.

In [My Garage](http://127.0.0.1:3000/garage), add the **2021 BMW M4 Competition** from the catalog. It opens in a stationary three-quarter view. Choose **Customize** to compare twelve paint swatches or a custom HEX color, select a glossy, metallic or matte finish and save to that garage vehicle. Use the image view at any time.

Wave 4.5 adds **Edit plate → Confirm plate**, calibrated BMW front and rear plates, image framing and perspective placement on private cutouts. Run the database migrations before starting an upgraded checkout. See [framing and plate controls](docs/GARAGE.md#framing-and-plates) and [coverage by asset](docs/vehicle-assets.md#plate-mounts-and-image-coverage).

Search 60 catalog combinations across 21 brands by name, year, engine, `3D`, `prototype` or `2D`. Alternatively select Brand → Model → Generation → Year → Engine and confirm the trim and body. Nineteen combinations use 17 licensed artist models. Another 23 have approximate GarageX exterior prototypes. The other 18 have temporary 2D previews. All have transparent studio images. Private cutouts remain available. See the [inventory and accuracy limits](docs/wave5-vehicle-assets.md), [Armenian market backlog](docs/wave5-armenia-catalog.md), [catalog sources](docs/CATALOG.md) and [asset installation instructions](docs/vehicle-assets.md).

Authorized staff can manage variants and their local GLB or glTF manifests at [Django admin](http://127.0.0.1:8000/admin/). For a first local administrator, run `backend\.venv\Scripts\python.exe backend\manage.py createsuperuser` interactively. Administration is optional for normal garage use.

To upgrade from Wave 3, keep your existing database and environment file. Run `npm.cmd --prefix frontend ci`, start the existing database and run the migration and catalog import commands below. Compose also runs both commands at startup. The GLB is served locally without additional downloads.

## Wave 3

[My Garage](http://127.0.0.1:3000/garage) supports multiple private cars, an active selection, editable details, mileage and optional AM, RU or US plates. Start from a [catalog reference](docs/CATALOG.md) or upload a photo and review the transparent cutout. Registration offers both paths and a skip link. Return from Profile or the signed-in My Garage navigation.

Upgrading from Wave 2? Keep the root `.env` and database, install the updated backend dependencies, migrate and run `import_catalog`. See [model installation, licensing and private storage](docs/GARAGE.md) before enabling automatic cutouts. Catalog and manual selection work without downloaded weights.

## Planned features
- Customization Studio will expand beyond the current 3D paint preview to wheels, exterior parts and image-based changes.
- Technical database: manufacturer-verified oil, coolant, capacities and service intervals.
- Maintenance and expenses: manual odometer updates, service history and reminders.
- AI assistant: source-grounded guidance.

## Wave 2

The landing page includes a vehicle gallery, four feature previews and a live API indicator. Accounts support registration, login with a username or email address, profile editing, password changes, recovery and logout.

The frontend uses Next.js App Router, TypeScript, Tailwind CSS, Framer Motion and Lucide React. The API uses Django, Django REST Framework, PostgreSQL, django-environ, django-cors-headers and drf-spectacular.

## Run locally

Start commands in the repository root. Choose one setup below. Both use the same ports and separate database storage.

| Service | Address |
| --- | --- |
| Landing page | [http://127.0.0.1:3000](http://127.0.0.1:3000) |
| Accounts | [Sign up](http://127.0.0.1:3000/register) · [Log in](http://127.0.0.1:3000/login) · [Profile](http://127.0.0.1:3000/profile) · [Forgot password](http://127.0.0.1:3000/forgot-password) |
| API health | [http://127.0.0.1:8000/api/health/](http://127.0.0.1:8000/api/health/) |
| Local PostgreSQL | `127.0.0.1:55432` |

### Upgrading from Wave 1

Keep your existing database and root `.env`. The new settings have defaults for native local development. Start the database and run `backend\.venv\Scripts\python.exe backend\manage.py migrate` on Windows, or rebuild with Compose for automatic migration. The first accounts migration stays in place.

Migration `accounts.0002_unique_email_ci` preserves legacy users with blank email addresses. It stops before changing data if existing nonblank addresses conflict after trimming and lowercasing. Verify ownership and correct any conflicting addresses before rerunning the migration. New registrations require an email.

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
backend\.venv\Scripts\python.exe backend\manage.py import_catalog
# Optional local YOLO11 weights for automatic background removal (AGPL-3.0)
backend\.venv\Scripts\python.exe backend\manage.py install_garage_model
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

Compose starts PostgreSQL, migrates Django, imports the catalog, purges expired drafts and serves a standalone Next.js build. It mounts `backend/.models` read-only. See the [Compose model installer](docs/GARAGE.md) for a Docker-only setup. The page can load while the API starts. Rebuild after code or public configuration changes. Run `docker compose down` to stop the stack and retain the database volume. This setup uses Django's development server and is for local use.

### Configuration

- `scripts/init_env.py` generates random values for `POSTGRES_PASSWORD` and `DJANGO_SECRET_KEY` in the ignored root `.env`. It leaves an existing file intact. Alternatively, copy `.env.example` to `.env` and supply both secrets yourself. Keep credentials consistent with any previously initialized database.
- Native Django reads `POSTGRES_*` or an optional PostgreSQL `DATABASE_URL` override. Compose connects to `db:5432` internally and exposes `POSTGRES_PORT` only on the host loopback interface.
- `NEXT_PUBLIC_API_BASE_URL` must be reachable from the browser and include `/api`. Restart development or rebuild the production frontend after changing it. Keep the frontend's exact origin in `CORS_ALLOWED_ORIGINS` and the API host in `DJANGO_ALLOWED_HOSTS`.
- Keep `DJANGO_DEBUG=true` confined to development. Never put secrets in public frontend settings or commit `.env`.

### Sessions and recovery

Use the same hostname for the frontend and API. The local browser client aligns `localhost` and `127.0.0.1` for the default port-based setup. Keep `FRONTEND_URL` set to the public frontend origin that should receive reset links. Its default is `http://127.0.0.1:3000`.

To test recovery, register, log out and request a link from **Forgot password**. With debug enabled and no explicit mail backend, Django prints the message to its terminal. For Compose, view the backend terminal with `docker compose logs -f backend`. Keep that output private. Open the full link, including the fragment after `#`, and choose a new password. The reset page removes the secret from the address bar. Reopen the original email link if you reload the form. Links expire after 3,600 seconds by default.

For SMTP, set `EMAIL_BACKEND=django.core.mail.backends.smtp.EmailBackend`, `DEFAULT_FROM_EMAIL`, `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USE_TLS`, `EMAIL_HOST_USER` and `EMAIL_HOST_PASSWORD` in the backend environment. A blank backend with debug disabled selects SMTP. Use HTTPS with debug disabled. See [security](docs/SECURITY.md) for deployment considerations.

## Verification

With the development database running, use PowerShell from the repository root.

```powershell
npm.cmd --prefix frontend run lint
npm.cmd --prefix frontend run typecheck
npm.cmd --prefix frontend test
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

In OneDrive-backed Windows folders, a rebuild after `next start` can report `EPERM` under `frontend\.next\server\route-cache`. Stop the frontend first. If the error persists, move that generated cache folder to an unused location outside `frontend\.next` and rerun the build. The application recreates the cache.

With both applications running, `Invoke-RestMethod http://127.0.0.1:8000/api/health/` should return `ok` and `GarageX API`. Open the landing page and look for **API online**. Stop Django and reload the page to see **API unavailable**. Restart Django and select **Retry API connection** to recover.

### Browser tests on Windows

Keep PostgreSQL running and stop the normal Django server on port 8000. Start the built frontend on port 3000 using the default API URL. From another PowerShell terminal run the following commands with Chrome installed.

```powershell
backend\.venv\Scripts\python.exe -m pip install -r backend\requirements-browser.txt
backend\.venv\Scripts\python.exe backend\manage.py test accounts.browser garage.browser garage.studio_browser customization.browser customization.plate_browser vehicles.browser
# Optional Firefox pass
backend\.venv\Scripts\python.exe -m playwright install firefox
$env:GARAGEX_BROWSER = "firefox"
backend\.venv\Scripts\python.exe backend\manage.py test garage.browser
Remove-Item Env:GARAGEX_BROWSER
```

To capture review evidence, set `$env:GARAGEX_GARAGE_SCREENSHOTS = "1"` before the browser suite. Generate the local gallery afterwards with `node frontend/tools/studio-review.mjs --refresh`. A single group can be repeated with `backend\.venv\Scripts\python.exe backend\manage.py test vehicles.browser.CatalogStudio.test_batch_01`. Choose 01 through 10, and use fresh captures whenever the build changes.

The suite launches a headless browser and a Django live server backed by a separate test database. It uses the in-memory test mailbox. Do not run it concurrently with the backend unit tests, which share the same test database name.

### Development GLB loading regression

React replays effects in development. Test this separately from the optimized build. Keep PostgreSQL running and leave port 8000 free for Django's test server. Run `npm.cmd --prefix frontend run dev -- --hostname 127.0.0.1 --port 3015` with the normal local API URL on port 8000. From another PowerShell window at the repository root, run the following after installing the browser requirements.

```powershell
$env:GARAGEX_FRONTEND_PORT = "3015"
$env:GARAGEX_EXPECT_STRICT_REPLAY = "1"
backend\.venv\Scripts\python.exe backend\manage.py test customization.browser.ModelLoadingBrowser customization.browser.StudioBrowser.test_private_snapshot_preserves_orbit_and_interrupts_loading
```

Chrome is the default. To check Firefox, install the Playwright browser with `backend\.venv\Scripts\python.exe -m playwright install firefox`, set `$env:GARAGEX_BROWSER = "firefox"` and repeat the test command. Use a fresh shell for the normal production suite. It runs the same loading checks without expecting the development-only replay.

The viewer defers the first load until the effect survives its initial cleanup. This prevents a new Three.js loader from sharing an already aborted URL request. Keep the cancellation of real in-flight requests on unmount. The regression observes both the effect lifecycle and the actual fetch signals for the M4, W124, W211 and E39.

See [roadmap](docs/ROADMAP.md), [architecture](docs/ARCHITECTURE.md), [API](docs/API.md), [security](docs/SECURITY.md) and [landing page imagery](docs/ASSETS.md).
