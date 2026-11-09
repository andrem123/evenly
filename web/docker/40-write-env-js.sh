#!/bin/sh
# Writes runtime config for the Angular app from env vars (runs on every container start).
set -e
cat > /usr/share/nginx/html/env.js <<EOF
window.__env = { apiUrl: "${API_URL}" };
EOF
echo "env.js written with API_URL=${API_URL}"
