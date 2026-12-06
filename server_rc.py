"""Container entrypoint: private backend behind same-origin gateway."""
import os, threading, logging, signal
from pathlib import Path
from http.server import ThreadingHTTPServer
import server_v09, monitor
class Handler(server_v09.Handler):
 def do_GET(self):
  if self.path == '/healthz': return self.reply({'status':'ok'})
  if not self.path.startswith('/api/'): return self.reply({'error':'Not found'},404)
  return super().do_GET()
 def do_HEAD(self):
  self.send_error(405)
 def do_POST(self):
  origin=self.headers.get('Origin')
  allowed=os.environ.get('PUBLIC_ORIGIN','http://localhost:8080')
  if origin and origin != allowed: return self.reply({'error':'Origin denied'},403)
  # PUBLIC_ORIGIN já está na allowlist central (hardening.origin_allowed),
  # então o cabeçalho segue intacto para os handlers legados.
  return super().do_POST()
def main():
 logging.basicConfig(level=logging.INFO)
 path=Path(os.environ.get('MONITOR_DB','/data/monitor.sqlite3'));path.parent.mkdir(parents=True,exist_ok=True)
 stop=threading.Event(); server=ThreadingHTTPServer(('0.0.0.0',8765),Handler);server.monitor=monitor.Monitor(path)
 if os.getenv('MONITOR_SCHEDULER')=='true':threading.Thread(target=monitor.schedule,args=(server.monitor,stop,max(60,int(os.getenv('MONITOR_INTERVAL_SECONDS','900')))),daemon=True).start()
 def shutdown(*_): threading.Thread(target=server.shutdown,daemon=True).start()
 signal.signal(signal.SIGTERM,shutdown);signal.signal(signal.SIGINT,shutdown)
 try:server.serve_forever()
 finally:stop.set();server.server_close()
if __name__=='__main__':main()
