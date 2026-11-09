# Evenly API — Laravel served by FrankenPHP (a single-binary PHP web server).
# Stages: vendor (prod deps) / vendor-dev -> base -> dev (adds dev deps for tests) / production (default, last).

FROM composer:2 AS vendor
WORKDIR /app
COPY composer.json composer.lock ./
RUN composer install --no-dev --no-scripts --no-autoloader --prefer-dist --no-interaction
COPY . .
RUN composer dump-autoload --optimize --no-dev

FROM vendor AS vendor-dev
RUN composer install --prefer-dist --no-interaction --no-scripts && composer dump-autoload --optimize

FROM dunglas/frankenphp:1-php8.5 AS base
RUN install-php-extensions pdo_mysql opcache
WORKDIR /app
ENV APP_ENV=production \
    APP_DEBUG=false \
    LOG_CHANNEL=stderr \
    DB_CONNECTION=mysql \
    SESSION_DRIVER=array \
    CACHE_STORE=file \
    PORT=8000
COPY --from=vendor /app /app
COPY docker/entrypoint.sh /usr/local/bin/entrypoint
RUN chmod +x /usr/local/bin/entrypoint \
    && mkdir -p storage/framework/cache storage/framework/views storage/logs bootstrap/cache
EXPOSE 8000
HEALTHCHECK --interval=10s --timeout=3s --start-period=30s CMD curl -fs "http://localhost:${PORT:-8000}/api/health" || exit 1
ENTRYPOINT ["entrypoint"]

# Used by docker-compose locally: same image plus dev dependencies so `php artisan test` works.
FROM base AS dev
COPY --from=vendor-dev /app/vendor /app/vendor
RUN php artisan package:discover && touch .env

# Default target (what Railway builds).
FROM base AS production
