#!/bin/sh
# Double-click to preview the app in your default browser. It is visible only on this Mac.
# To stop, press Control-C or close the Terminal window.
cd "$(dirname "$0")" || exit 1
exec python3 - <<'PYTHON'
import subprocess
import sys
import urllib.request
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

URL = "http://localhost:8000"

class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")  # Always show the latest version
        super().end_headers()

    def log_message(self, *args):
        pass

def already_running():
    try:
        with urllib.request.urlopen(URL, timeout=2) as page:
            return b"<title>Sudoku Cracker</title>" in page.read()
    except OSError:
        return False

try:
    server = ThreadingHTTPServer(("127.0.0.1", 8000), Handler)
except OSError:
    if already_running():
        print("The preview is already running, so I just opened it again.")
        subprocess.run(["open", URL])
        sys.exit()
    sys.exit("Couldn't start: another program is using port 8000.")

print(f"Previewing at {URL}\nTo stop, press Control-C or close this window.", flush=True)
subprocess.run(["open", URL])
try:
    server.serve_forever()
except KeyboardInterrupt:
    print("\nStopped.")
PYTHON
