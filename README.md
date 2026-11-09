# Evenly

A small app for splitting group expenses. Create a group, add members, log what people paid, and Evenly works out each person's balance and the fewest payments needed to settle up.

- **API:** Laravel 13 (PHP 8.5) REST API, served by FrankenPHP
- **Database:** MySQL 8.4
- **Web:** Angular 22 (standalone components, signals), Tailwind CSS 4, Chart.js, served by nginx
- **Infra:** Docker + docker-compose locally; separate Dockerfiles per service, ready for Railway

## Run it locally

You only need Docker. PHP, Composer, MySQL and Node all run inside containers.

```sh
docker compose up --build
```

| What | URL |
| --- | --- |
| Dashboard | http://localhost:8080 |
| API | http://localhost:8000/api |
| Health check | http://localhost:8000/api/health |
| MySQL (from your host) | `localhost:3307`, user/pass `evenly` / `evenly` |

On first start the API runs migrations and seeds a demo group, "Lisbon Trip", with 4 members and 13 expenses.

Useful commands:

```sh
docker compose run --rm api php artisan test   # run the PHPUnit tests (SQLite in memory, no MySQL needed)
docker compose logs -f api                     # follow API logs
docker compose down -v                         # stop and delete the database (re-seeds on next start)
```

To work on the frontend with live reload, keep the API running in Docker and run `npm install && npm start` in `web/`, then open http://localhost:4200.

## Architecture

```
 Browser ──► web (nginx :8080)        static Angular build + /env.js runtime config
    │
    └──────► api (FrankenPHP :8000)   Laravel REST API under /api
                 │
                 └──► mysql (:3306)   groups, members, expenses
```

The browser calls the API directly. The API allows that through CORS (`CORS_ALLOWED_ORIGINS`).

```
evenly/
├── docker-compose.yml
├── api/                          Laravel
│   ├── Dockerfile                multi-stage: composer deps → FrankenPHP runtime
│   ├── docker/entrypoint.sh      optimize → migrate (with retries) → seed (optional) → serve
│   ├── app/Models/               Group, Member, Expense
│   ├── app/Http/Controllers/     one controller per resource + balances + stats
│   ├── app/Http/Requests/        expense validation
│   ├── app/Http/Resources/       JSON output shape
│   ├── app/Services/BalanceCalculator.php   the splitting / settle-up logic
│   ├── database/migrations/      tables
│   ├── database/seeders/DemoSeeder.php
│   ├── routes/api.php            all endpoints
│   └── tests/Feature/BalanceTest.php
└── web/                          Angular
    ├── Dockerfile                multi-stage: node build → nginx
    ├── docker/                   nginx config template + env.js writer
    └── src/app/
        ├── core/                 API service, app state (GroupStore), types, config
        ├── balances/ expenses/ members/ stats/   one card component each
        └── app.html              page layout
```

### How the money works

- Amounts are stored as **integer cents**, so there are no floating point rounding errors. The API takes and returns normal decimals (`12.50`).
- Each expense is **split equally among the group's current members**. If it doesn't divide evenly, the leftover cents go one each to the first members (by id), so shares always add up to the exact total. Example: €10.00 between 3 people is 3.34 + 3.33 + 3.33.
- A member's **net balance** is what they paid minus their share. Positive means they're owed money, negative means they owe. All nets add up to zero.
- **Settle up** pairs the biggest debtor with the biggest creditor, pays off the smaller of the two amounts, and repeats. That gives at most one payment fewer than the number of members.
- Because splits use the *current* members, adding a member also gives them a share of earlier expenses. To keep things consistent, a member who has paid for something can't be deleted (the API returns `409`).

## API

All endpoints are JSON under `/api`. Resource endpoints return `{ "data": ... }`, as Laravel does by default.

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/groups` | list groups with member counts |
| POST | `/groups` | `{ name, currency? }` (currency defaults to `EUR`) |
| GET / PUT / DELETE | `/groups/{id}` | GET includes members; DELETE removes everything in the group |
| GET / POST | `/groups/{id}/members` | POST `{ name }` |
| GET / PUT / DELETE | `/members/{id}` | DELETE returns `409` if the member paid for an expense |
| GET / POST | `/groups/{id}/expenses` | POST `{ description, amount, category, paid_by_member_id, spent_on }` |
| GET / PUT / PATCH / DELETE | `/expenses/{id}` | |
| GET | `/groups/{id}/balances` | paid / share / net per member, plus `settlements` (who pays whom) |
| GET | `/groups/{id}/stats/categories` | total and count per category, largest first |
| GET | `/health` | checks the database connection |

Categories: `food`, `groceries`, `transport`, `accommodation`, `entertainment`, `utilities`, `other`.

Example:

```sh
curl localhost:8000/api/groups/1/balances
```

## Configuration

All configuration comes from environment variables.

**API** (`api/`)

| Variable | Example | Notes |
| --- | --- | --- |
| `APP_KEY` | `base64:...` | **Required.** Generate with `docker compose run --rm api php artisan key:generate --show` |
| `APP_ENV` / `APP_DEBUG` | `production` / `false` | defaults in the image |
| `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD` | | MySQL connection (`DB_URL` also works) |
| `CORS_ALLOWED_ORIGINS` | `https://evenly-web.up.railway.app` | comma-separated; defaults to `*` |
| `SEED_DEMO` | `true` | seed the demo group on startup if the database has no groups |
| `PORT` | `8000` | port to listen on (Railway sets this) |

**Web** (`web/`)

| Variable | Example | Notes |
| --- | --- | --- |
| `API_URL` | `https://evenly-api.up.railway.app/api` | written into `/env.js` when the container starts, so one image works everywhere |
| `PORT` | `80` | port nginx listens on (Railway sets this) |

docker-compose has working defaults for all of these, including a dev-only `APP_KEY`. To override them, copy `.env.example` to `.env`.

## Deploy to Railway

Create one Railway project with three services:

1. **MySQL:** add Railway's MySQL database.
2. **api:** deploy from this repo with **Root Directory** `api`. Railway uses `api/Dockerfile` and `api/railway.json` (health check `/api/health`). Set these variables:
   - `APP_KEY` = output of `php artisan key:generate --show`
   - `DB_HOST=${{MySQL.MYSQLHOST}}`, `DB_PORT=${{MySQL.MYSQLPORT}}`, `DB_DATABASE=${{MySQL.MYSQLDATABASE}}`, `DB_USERNAME=${{MySQL.MYSQLUSER}}`, `DB_PASSWORD=${{MySQL.MYSQLPASSWORD}}`
   - `CORS_ALLOWED_ORIGINS` = the web service's public URL
   - optionally `SEED_DEMO=true`
   - generate a public domain for the service.
3. **web:** deploy from this repo with **Root Directory** `web`. Set `API_URL` = the api's public URL + `/api`, and generate a public domain.

Migrations run automatically every time the api container starts.
