#!/bin/bash
# Ensure local RPC calls bypass any system/IDE HTTP proxy
unset HTTP_PROXY HTTPS_PROXY http_proxy https_proxy
export NO_PROXY="127.0.0.1,localhost,::1"
export no_proxy="127.0.0.1,localhost,::1"
export HOST="0.0.0.0"

# Load environment variables safely from .env without word-splitting or glob expansion
if [ -f .env ]; then
  set -a
  # shellcheck disable=SC1091
  . ./.env
  set +a
fi
exec node .output/server/index.mjs
