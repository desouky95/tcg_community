#!/bin/bash
set -euo pipefail

declare -A seen_hosts=()
for key in STOREFRONT_DOMAIN COLLECTOR_DOMAIN API_DOMAIN MEDUSA_DOMAIN CMS_DOMAIN; do
  value=${!key:-}
  if [[ ! $value =~ ^[a-zA-Z0-9][a-zA-Z0-9.-]*$ ]]; then
    echo "$key must be a hostname without a scheme, path, or port" >&2
    exit 1
  fi
  if [[ -n ${seen_hosts[${value,,}]:-} ]]; then
    echo "$key duplicates another service hostname" >&2
    exit 1
  fi
  seen_hosts[${value,,}]=1
  export "$key"
done
# The bundle owns Redis; ignore obsolete external/local-development URLs.
export BACKEND_REDIS_URL=redis://127.0.0.1:6379
export BACKEND_EVENTS_REDIS_URL=$BACKEND_REDIS_URL
export API_PUBLIC_WEB_URL=${API_PUBLIC_WEB_URL:-https://$STOREFRONT_DOMAIN}
export BACKEND_STOREFRONT_URL=${BACKEND_STOREFRONT_URL:-https://$STOREFRONT_DOMAIN}
export NODE_ENV=production
# Restrict substitution to public hostnames; preserve Nginx request variables.
envsubst '${STOREFRONT_DOMAIN} ${COLLECTOR_DOMAIN} ${API_DOMAIN} ${MEDUSA_DOMAIN} ${CMS_DOMAIN}' \
  < /etc/nginx/app-platform.conf.template > /tmp/nginx.app-platform.conf
nginx -t -c /tmp/nginx.app-platform.conf

pids=()
stop() {
  trap - EXIT TERM INT
  for pid in "${pids[@]}"; do kill -TERM -- "-$pid" 2>/dev/null || true; done
  wait || true
}
trap stop EXIT
trap 'exit 0' TERM INT

echo "Starting bundle: nginx=8080 storefront=3000 medusa=9000 api=3333 cms=1337 redis=6379"

start_labeled_app() {
  local label=$1 directory=$2
  shift 2
  (cd "$directory"; exec setsid bash -o pipefail -c 'label=$1; shift; "$@" 2>&1 | sed -u "s/^/[$label] /"' _ "$label" "$@") &
  pids+=("$!")
}

# shortcut: Redis state is ephemeral, use external durable Redis before scaling or retaining queued jobs.
setsid redis-server --bind 127.0.0.1 --port 6379 --protected-mode yes \
  --daemonize no --dir /tmp --save "" --appendonly no &
pids+=("$!")
for attempt in {1..100}; do
  if [[ $(timeout 1 redis-cli -h 127.0.0.1 ping 2>/dev/null) == PONG ]]; then break; fi
  if ! kill -0 "${pids[0]}" 2>/dev/null; then
    echo 'Redis exited before startup completed' >&2
    exit 1
  fi
  sleep 0.1
done
if [[ $(timeout 1 redis-cli -h 127.0.0.1 ping 2>/dev/null) != PONG ]]; then
  echo 'Redis did not become ready' >&2
  exit 1
fi

# Postgres pool caps: api 4 + queue 3 + scraper 2 + medusa 5 + cms 4 = 18, under a small managed DB's ~22 usable slots.
start_labeled_app MEDUSA /app/.medusa/server /usr/local/bin/run-app BACKEND env NODE_ENV=production HOST=127.0.0.1 PORT=9000 /app/node_modules/.bin/medusa start --port 9000
start_labeled_app STOREFRONT /srv/public-web /usr/local/bin/run-app PUBLIC_WEB env NODE_ENV=production HOSTNAME=127.0.0.1 PORT=3000 node apps/public-web/server.js
start_labeled_app API /srv/api /usr/local/bin/run-app API env NODE_ENV=production HOST=127.0.0.1 PORT=3333 node bin/server.js
if [[ ${API_QUEUE_DRIVER:-database} == database ]]; then
  start_labeled_app API_QUEUE /srv/api /usr/local/bin/run-app API env HOST=127.0.0.1 PORT=3333 API_DB_POOL_MAX=3 node ace.js queue:work
  start_labeled_app API_SCRAPER /srv/api /usr/local/bin/run-app API env HOST=127.0.0.1 PORT=3333 API_DB_POOL_MAX=2 node ace.js queue:work --queue=scraper --concurrency=1
fi
# Strapi exits with status 1 on one refused database connection at boot. Retry that here: any exit below restarts every app.
# Later crashes and other statuses still stop the container.
start_labeled_app CMS /srv/cms bash -c '
  for attempt in 1 2 3 4 5; do
    started=$SECONDS status=0
    "$@" || status=$?
    if ((status != 1 || SECONDS - started > 120 || attempt == 5)); then exit "$status"; fi
    echo "Strapi failed to start (attempt $attempt of 5); retrying in $((attempt * 5))s" >&2
    sleep $((attempt * 5))
  done' _ /usr/local/bin/run-app CMS env NODE_ENV=production HOST=127.0.0.1 PORT=1337 ./node_modules/.bin/strapi start
setsid node /usr/local/bin/bundle-readiness.mjs &
pids+=("$!")
setsid nginx -c /tmp/nginx.app-platform.conf -g 'daemon off;' &
pids+=("$!")

# Any process exiting terminates the container so the platform restarts the group.
wait -n "${pids[@]}" || true
echo 'An application process exited; stopping the container' >&2
exit 1
