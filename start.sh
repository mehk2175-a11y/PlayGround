#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname -- "$0")"
PROJECT_DIR="$PWD"
BUILD_DIR="$PROJECT_DIR/dist"
PORT="${PORT:-3000}"
: "${OPENCODE_WEB_DIR:?OPENCODE_WEB_DIR must point to the worker metadata directory}"

if [[ ! "$PORT" =~ ^[0-9]+$ ]] || (( PORT < 1 || PORT > 65535 )); then
  echo "PORT must be an integer from 1 to 65535." >&2
  exit 1
fi

/usr/bin/time -p install -d "$OPENCODE_WEB_DIR"
/usr/bin/time -p rm -rf -- "$BUILD_DIR"
/usr/bin/time -p install -d "$BUILD_DIR"
/usr/bin/time -p cp index.html game.js "$BUILD_DIR/"
/usr/bin/time -p cp -R assets "$BUILD_DIR/assets"
/usr/bin/time -p /usr/bin/printf '{"project":"%s","directory":"%s"}\n' "$PROJECT_DIR" "$BUILD_DIR" > "$OPENCODE_WEB_DIR/deployment-output.json"

# Keep the server in the foreground so the runtime launcher can supervise it.
/usr/bin/time -p python3 -m http.server "$PORT" --bind 0.0.0.0 --directory "$BUILD_DIR"
