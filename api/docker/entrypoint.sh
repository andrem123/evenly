#!/bin/sh
set -e
cd /app

# Allow one-off commands, e.g. `docker compose run --rm api php artisan test`.
if [ "$#" -gt 0 ]; then
  exec "$@"
fi

if [ -z "$APP_KEY" ]; then
  echo "APP_KEY is not set. Generate one with: php artisan key:generate --show" >&2
  exit 1
fi

# Cache config/routes using the env vars of this container.
php artisan optimize

# Run migrations, retrying while the database is still starting up.
attempt=1
until php artisan migrate --force --isolated; do
  if [ "$attempt" -ge 30 ]; then
    echo "Database not reachable after $attempt attempts, giving up." >&2
    exit 1
  fi
  echo "Waiting for database (attempt $attempt)..."
  attempt=$((attempt + 1))
  sleep 2
done

if [ "$SEED_DEMO" = "true" ]; then
  php artisan db:seed --force
fi

exec frankenphp php-server --root /app/public --listen ":${PORT:-8000}"
