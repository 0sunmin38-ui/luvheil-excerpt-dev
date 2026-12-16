#!/bin/sh
cd "$(dirname "$0")" || exit 1
echo "Hub CMS: http://127.0.0.1:${1:-8765}/cms/admin.html  (hub: http://127.0.0.1:${1:-8765}/)"
exec python3 cms/server.py "${1:-8765}"
