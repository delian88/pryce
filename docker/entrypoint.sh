#!/bin/sh
# Container entrypoint: load secrets from Doppler at runtime when DOPPLER_TOKEN is set.
#
# DOPPLER_TOKEN must be a service token scoped to one project/config (e.g. prd).
# The token selects the project and config, so no other Doppler settings are needed.
# Secrets from Doppler override variables already set on the container.
# Without DOPPLER_TOKEN, the app starts with the container's own environment.
set -eu

if [ -n "${DOPPLER_TOKEN:-}" ]; then
  echo "[entrypoint] DOPPLER_TOKEN found; loading secrets from Doppler"
  exec doppler run --no-check-version -- "$@"
fi

echo "[entrypoint] DOPPLER_TOKEN not set; starting with container environment only"
exec "$@"
