#!/bin/sh
# Shows the app at http://localhost:8000, visible only on this Mac. Press Control-C to stop.
cd "$(dirname "$0")" || exit 1
exec python3 - <<'PYTHON'
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")  # Always show the latest version
        super().end_headers()

    def log_message(self, *args):
        pass

print("Open http://localhost:8000 in your browser. Press Control-C to stop.", flush=True)
try:
    ThreadingHTTPServer(("127.0.0.1", 8000), Handler).serve_forever()
except KeyboardInterrupt:
    print("\nStopped.")
PYTHON
