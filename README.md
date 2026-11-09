# Evenly

A small app for splitting group expenses. Create a group, share its private link, log what people paid and who it was for, and Evenly works out the fewest payments needed to settle up. Record those payments and everyone moves back to zero.

- **API:** Laravel 13 (PHP 8.5) REST API, served by FrankenPHP
- **Database:** MySQL 8.4
- **Web:** Angular 22 (standalone components, signals, router), Tailwind CSS 4, Motion (spring animations, off when the OS asks for reduced motion), Lucide icons, Archivo + Inter fonts, served by nginx
- **Infra:** Docker + docker-compose locally; separate Dockerfiles per service, ready for Railway

## Run it locally

You only need Docker. PHP, Composer, MySQL and Node all run inside containers.

```sh
docker compose up --build
```

| What | URL |
| --- | --- |
| Home (create a group) | http://localhost:8080 |
| Demo group | http://localhost:8080/g/demo |
| API | http://localhost:8000/api |
| Health check | http://localhost:8000/api/health |
| MySQL (from your host) | `localhost:3307`, user/pass `evenly` / `evenly` |

On start the API runs migrations and seeds the demo group (if it isn't there yet): "Oaxaca Trip", in Mexican pesos, with 4 people, 13 expenses (a few split between only some of them) and one payment. It lives at `/g/demo`.

Useful commands:

```sh
docker compose run --rm api php artisan test   # run the PHPUnit tests (SQLite in memory, no MySQL needed)
docker compose logs -f api                     # follow API logs
docker compose down -v                         # stop and delete the database (re-seeds the demo on next start)
```

To work on the frontend with live reload, keep the API running in Docker and run `npm install && npm start` in `web/`, then open http://localhost:4200.

## Architecture

```
 Browser ──► web (nginx :8080)        static Angular app (/ and /g/:slug) + /env.js runtime config
    │
    └──────► api (FrankenPHP :8000)   Laravel REST API under /api
                 │
                 └──► mysql (:3306)   groups, members, expenses, expense_member, payments
```

The browser calls the API directly. The API allows that through CORS (`CORS_ALLOWED_ORIGINS`).

```
evenly/
├── docker-compose.yml
├── api/                          Laravel
│   ├── Dockerfile                multi-stage: composer deps → FrankenPHP runtime
│   ├── docker/entrypoint.sh      optimize → migrate (with retries) → seed (optional) → serve
│   ├── app/Models/               Group, Member, Expense, Payment
│   ├── app/Http/Controllers/     one controller per resource + balances + stats
│   ├── app/Http/Requests/        expense + payment validation
│   ├── app/Http/Resources/       JSON output shape
│   ├── app/Services/BalanceCalculator.php   the splitting / settle-up logic
│   ├── database/migrations/      tables
│   ├── database/seeders/DemoSeeder.php
│   ├── routes/api.php            all endpoints
│   └── tests/Feature/            BalanceTest, PaymentTest, GroupLinkTest
└── web/                          Angular
    ├── Dockerfile                multi-stage: node build → nginx
    ├── docker/                   nginx config template + env.js writer
    └── src/app/
        ├── pages/                home.page (create a group), group.page (/g/:slug)
        ├── group/                settle-up, category-bar, activity-list, balances-list,
        │                         members-list, expense-dialog (bottom sheet)
        ├── shared/               wordmark, copy-link button, count-up number
        ├── core/                 API service, GroupStore (signals), money formatting, categories
        └── ../styles.css         brand tokens (colors, fonts) and shared classes
```

### Private links

There are no accounts and no public list of groups. Each group gets a random 10-character slug (like `/g/k3f9x2ab7q`, 36^10 possibilities). Anyone with the link can view and edit that group. Every API route goes through the slug, and expenses, members and payments are looked up *inside* that group, so knowing a numeric id from another group gets you a 404.

### How the money works

- Amounts are stored as **integer cents**, so there are no floating point rounding errors. The API takes and returns normal decimals (`12.50`). New groups default to **MXN**.
- Each expense stores **who it's split between** (its participants). By default that's everyone in the group at the time. Adding someone later doesn't change past expenses: they only share in expenses added after they join.
- The split is **equal among the participants**. If it doesn't divide evenly, the leftover cents go one each to the first participants (by id), so shares always add up exactly. Example: $10.00 between 3 people is 3.34 + 3.33 + 3.33.
- **Payments** record money one person gave another to settle up. The payer's balance goes up and the receiver's goes down, so both move toward zero.
- A member's **balance** = what they paid − their share + payments sent − payments received. Positive means they get money back, negative means they owe. All balances add up to zero.
- **Settle up** pairs the biggest debtor with the biggest creditor, pays off the smaller of the two amounts, and repeats. That gives at most one payment fewer than the number of people. "Mark as paid" in the app records exactly that payment.
- Someone who appears in any expense or payment can't be removed (the API returns `409`).

## API

All endpoints are JSON under `/api`. Resource endpoints return `{ "data": ... }`, as Laravel does by default.

| Method | Path | Notes |
| --- | --- | --- |
| POST | `/groups` | `{ name, members: ["Ana", "Ben"], currency? }` → the new group with its `slug` (currency defaults to `MXN`) |
| GET / PUT / DELETE | `/groups/{slug}` | GET includes members. There is no `GET /groups` list. |
| GET / POST | `/groups/{slug}/members` | POST `{ name }` |
| GET / PUT / DELETE | `/groups/{slug}/members/{id}` | DELETE returns `409` if they're part of any expense or payment |
| GET / POST | `/groups/{slug}/expenses` | POST `{ description, amount, category, paid_by_member_id, spent_on, participant_ids? }` (leave out `participant_ids` to split between everyone) |
| GET / PUT / PATCH / DELETE | `/groups/{slug}/expenses/{id}` | |
| GET / POST | `/groups/{slug}/payments` | POST `{ from_member_id, to_member_id, amount, paid_on? }` (`paid_on` defaults to today) |
| DELETE | `/groups/{slug}/payments/{id}` | |
| GET | `/groups/{slug}/balances` | per member: `paid`, `share`, `sent`, `received`, `net`, plus `settlements` (who pays whom) |
| GET | `/groups/{slug}/stats/categories` | total and count per category, largest first |
| GET | `/health` | checks the database connection |

Categories: `food`, `groceries`, `transport`, `accommodation`, `entertainment`, `utilities`, `other`.

Example:

```sh
curl localhost:8000/api/groups/demo/balances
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
| `SEED_DEMO` | `true` | create the demo group (`/g/demo`) on startup if it doesn't exist |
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

## Screenshots

`screenshots/` has the home page, the demo group, the balances and members tabs, the add-expense sheet, the "All square" state and a freshly created group, each at desktop (1280px) and/or phone (400px) width.
