#!/bin/sh
# Start script for Dockerfile.render: migrate, create the admin, start the API in
# the background on 4100, then run the public site on Render's PORT (default 10000).
# If the API stops, /api/health fails and Render restarts the container.
set -e
cd /app/apps/api
/app/node_modules/.bin/prisma migrate deploy
node dist/prisma/seed.js
PORT=4100 node dist/src/index.js &
cd /app/web
PORT="${PORT:-10000}" exec node apps/web/server.js
