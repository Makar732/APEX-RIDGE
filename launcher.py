from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import os, webbrowser, threading
os.chdir(Path(__file__).resolve().parent / 'game')
class Local(SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path == '/sdk.js':
            self.send_response(204)
            self.send_header('Content-Type','application/javascript')
            self.end_headers()
        else:
            super().do_GET()
try:
    server = ThreadingHTTPServer(('127.0.0.1', 8765), Local)
except OSError:
    server = ThreadingHTTPServer(('127.0.0.1', 0), Local)
with server:
    url = 'http://127.0.0.1:%d/?build=vgo-refined' % server.server_port
    print('Apex Ridge: ' + url + '\nKeep this window open. Press Ctrl+C to stop.')
    threading.Timer(.35, webbrowser.open, (url,)).start()
    try: server.serve_forever()
    except KeyboardInterrupt: pass
