import json,os,threading,logging
from pathlib import Path
from http.server import ThreadingHTTPServer
import server_v07,monitor,bi,db
class Handler(server_v07.Handler):
 def do_POST(self):
  if self.path not in ('/api/bi','/api/bi-trends'):return super().do_POST()
  try:
   token=self.headers.get('Authorization',''); n=int(self.headers.get('Content-Length','0'))
   if not token.startswith('Bearer ') or not 0<n<=16000:return self.reply({'error':'unauthorized'},401)
   data=json.loads(self.rfile.read(n)); token=token[7:]
   if self.path.endswith('trends'):
    # Installation-wide data: only operator with monitor secret can access.
    if not monitor.valid_secret(self.headers.get('X-Monitor-Secret')):return self.reply({'error':'unauthorized'},401)
    if not db.call('/auth/v1/user',token):return self.reply({'error':'unauthorized'},401)
    return self.reply({'samples':bi.trends(self.server.monitor)})
   result=bi.report(data,token);result['csv']=bi.export_csv(result);return self.reply(result)
  except PermissionError:return self.reply({'error':'Empresa inacessível'},403)
  except Exception:return self.reply({'error':'Relatório indisponível; verifique período e configuração'},400)
if __name__=='__main__':
 logging.basicConfig(level=logging.INFO);m=monitor.Monitor(Path(__file__).parent/'monitor.sqlite3');stop=threading.Event();server=ThreadingHTTPServer(('127.0.0.1',8765),Handler);server.monitor=m
 if os.getenv('MONITOR_SCHEDULER')=='true':threading.Thread(target=monitor.schedule,args=(m,stop,max(60,int(os.getenv('MONITOR_INTERVAL_SECONDS','900')))),daemon=True).start()
 try:server.serve_forever()
 finally:stop.set();server.server_close()
