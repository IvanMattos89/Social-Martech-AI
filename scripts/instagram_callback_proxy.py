"""Expose ONLY the OAuth callback through a temporary HTTPS tunnel."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import http.client

class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass  # OAuth codes and state must never enter request logs.

    def do_GET(self):
        if self.path.partition('?')[0] != '/api/instagram/callback' or len(self.path) > 8300:
            self.send_error(404)
            return
        connection = http.client.HTTPConnection('127.0.0.1', 8765, timeout=35)
        try:
            headers = {'Cookie': self.headers.get('Cookie', '')}
            connection.request('GET', self.path, headers=headers)
            response = connection.getresponse()
            body = response.read(32001)
            if len(body) > 32000:
                raise ValueError('Response too large')
            self.send_response(response.status)
            for name, value in response.getheaders():
                if name.lower() in ('content-type', 'set-cookie', 'location', 'cache-control', 'referrer-policy', 'x-content-type-options', 'x-frame-options'):
                    self.send_header(name, value)
            self.send_header('Content-Length', str(len(body)))
            self.end_headers()
            self.wfile.write(body)
        except Exception:
            self.send_error(502, 'Callback unavailable')
        finally:
            connection.close()

if __name__ == '__main__':
    ThreadingHTTPServer(('127.0.0.1', 8766), Handler).serve_forever()
