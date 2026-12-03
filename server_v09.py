"""Restricted local server; deploy behind authenticated HTTPS gateway only after acceptance tests."""
import os,threading,logging
from pathlib import Path
from http.server import ThreadingHTTPServer
import server_v08,monitor,db
class Handler(server_v08.Handler):
 def setup(self):
  super().setup();self.connection.settimeout(20)
 def end_headers(self):
  self.send_header('X-Content-Type-Options','nosniff');self.send_header('Referrer-Policy','no-referrer');self.send_header('X-Frame-Options','DENY');super().end_headers()
 def do_POST(self):
  if self.headers.get('Origin') not in (None,'http://127.0.0.1:8765','http://localhost:8765','http://127.0.0.1:5173','http://localhost:5173'):return self.reply({'error':'Origem inválida'},403)
  if self.path in ('/api/ai','/api/persistent-ai'):return self.reply({'error':'Use RAG autenticado'},403)
  if self.path in ('/api/check','/api/aggregate') and not monitor.valid_secret(self.headers.get('X-Monitor-Secret')):return self.reply({'error':'Acesso operacional necessário'},403)
  return super().do_POST()
 def list_directory(self,path):return self.reply({'error':'Não encontrado'},404)
if __name__=='__main__':
 logging.basicConfig(level=logging.INFO);m=monitor.Monitor(Path(__file__).parent/'monitor.sqlite3');stop=threading.Event();server=ThreadingHTTPServer(('127.0.0.1',8765),Handler);server.monitor=m
 if os.getenv('MONITOR_SCHEDULER')=='true':threading.Thread(target=monitor.schedule,args=(m,stop,max(60,int(os.getenv('MONITOR_INTERVAL_SECONDS','900')))),daemon=True).start()
 try:server.serve_forever()
 finally:stop.set();server.server_close()
