#!/usr/bin/env bash
set -euo pipefail

base_url="${1:?Informe a URL da API}"
health=$(curl --fail --silent --show-error --retry 15 --retry-connrefused \
  --retry-delay 2 --max-time 5 "$base_url/healthz")
test "$health" = '{"status":"ok"}'
printf 'GET /healthz → %s\n' "$health"

conversion=$(curl --fail --silent --show-error --max-time 5 \
  "$base_url/convert?value=100&from=c&to=f")
test "$conversion" = '{"value":100,"from":"c","to":"f","result":212}'
printf 'GET /convert?value=100&from=c&to=f → %s\n' "$conversion"
