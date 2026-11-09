# Evenly web — build the Angular app with Node, serve the static files with nginx.

FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npx ng build

FROM nginx:1.29-alpine
# nginx's official image renders /etc/nginx/templates/*.template with envsubst on startup.
ENV PORT=80 \
    API_URL=http://localhost:8000/api
COPY docker/default.conf.template /etc/nginx/templates/default.conf.template
COPY docker/40-write-env-js.sh /docker-entrypoint.d/40-write-env-js.sh
RUN chmod +x /docker-entrypoint.d/40-write-env-js.sh
COPY --from=build /app/dist/web/browser /usr/share/nginx/html
EXPOSE 80
