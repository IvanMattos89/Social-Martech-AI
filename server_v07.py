import os,json,threading,logging
from http.server import ThreadingHTTPServer
from pathlib import Path
import app,monitor
class Handler(app.Handler):
 def log_message(self,*args): pass
 def do_GET(self):
  if self.path=='/api/monitor/status':
   if not monitor.valid_secret(self.headers.get('X-Monitor-Secret')):return self.reply({'error':'unauthorized'},401)
   return self.reply(self.server.monitor.latest())
  return super().do_GET()
 def do_POST(self):
  if self.path not in ('/api/monitor/poll','/api/monitor/event'):return super().do_POST()
  if not monitor.valid_secret(self.headers.get('X-Monitor-Secret')):return self.reply({'error':'unauthorized'},401)
  if self.path.endswith('/poll'):return self.reply(self.server.monitor.poll())
  try:
   token=self.headers.get('Authorization',''); n=int(self.headers.get('Content-Length','0'))
   if not token.startswith('Bearer ') or not 0<n<=16000:return self.reply({'error':'invalid request'},400)
   return self.reply(self.server.monitor.event(json.loads(self.rfile.read(n)),token[7:]))
  except Exception:return self.reply({'error':'invalid or unavailable'},400)
if __name__=='__main__':
 logging.basicConfig(level=logging.INFO,format='%(asctime)s %(levelname)s %(message)s')
 m=monitor.Monitor(Path(__file__).parent/'monitor.sqlite3'); stop=threading.Event()
 server=ThreadingHTTPServer(('127.0.0.1',8765),Handler);server.monitor=m
 if os.getenv('MONITOR_SCHEDULER')=='true':threading.Thread(target=monitor.schedule,args=(m,stop,max(60,int(os.getenv('MONITOR_INTERVAL_SECONDS','900')))),daemon=True).start()
 try:server.serve_forever()
 finally:stop.set();server.server_close()
