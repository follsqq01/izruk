#!/bin/zsh
set -e
cd "$(dirname "$0")"
if curl -sf http://127.0.0.1:8731/ | grep -q 'ИЗРУК'; then
 open http://127.0.0.1:8731/
 exit
fi
if ! .venv/bin/python -c 'import waitress, flask, PIL' 2>/dev/null; then
 python3 -m venv .venv
 .venv/bin/python -m pip install -r requirements.txt
fi
(sleep 1; open http://127.0.0.1:8731/) &
exec .venv/bin/python server.py
