"""Restricted local server; deploy behind authenticated HTTPS gateway only after acceptance tests."""
import os,threading,logging
from pathlib import Path
from http.server import ThreadingHTTPServer
import server_v08,monitor,db
import instagram_oauth as instagram
import urllib.parse
from http.cookies import SimpleCookie
class Handler(server_v08.Handler):
 def do_GET(self):
  path, _, query = self.path.partition('?')
  if path == instagram.CALLBACK:
   clear = False
   try:
    if len(query)>8192:raise ValueError('Retorno muito longo.')
    params=urllib.parse.parse_qs(query,keep_blank_values=True,max_num_fields=8)
    if any(len(v)!=1 for v in params.values()):raise ValueError('Parâmetros duplicados.')
    get=lambda key:params.get(key,[''])[0]
    if get('prepare'):
     instagram.consume(get('prepare'),get('browser'),remove=False)
     app_id,config_id,redirect=instagram.configuration()
     location='https://www.facebook.com/dialog/oauth?'+urllib.parse.urlencode(dict(client_id=app_id,config_id=config_id,redirect_uri=redirect,response_type='code',override_default_response_type='true',prompt='login',state=get('prepare')))
     self.send_response(303);self.send_header('Location',location)
     self.send_header('Set-Cookie','sm_ig_state='+get('browser')+'; Path=/api/instagram/callback; HttpOnly; Secure; SameSite=Lax; Max-Age=600')
     self.send_header('Cache-Control','no-store');self.end_headers();return
    cookie=SimpleCookie();cookie.load(self.headers.get('Cookie',''))
    browser=cookie['sm_ig_state'].value if 'sm_ig_state' in cookie else ''
    instagram.consume(get('state'),browser);clear=True
    if get('error'):raise ValueError('Autorização cancelada na Meta. Inicie novamente pelo painel.')
    if not get('code'):raise ValueError('Código de autorização ausente.')
    instagram.complete(get('code'))
    message='Instagram conectado. Volte ao painel local do SocialMatch para verificar as publicações.';status=200
   except ValueError as error:message=str(error);status=400
   except Exception:message='Não foi possível concluir o login. Verifique a configuração e as permissões da Meta e tente novamente.';status=502
   body=message.encode('utf-8');self.send_response(status);self.send_header('Content-Type','text/plain; charset=utf-8');self.send_header('Cache-Control','no-store')
   if clear:self.send_header('Set-Cookie','sm_ig_state=; Path=/api/instagram/callback; HttpOnly; Secure; SameSite=Lax; Max-Age=0')
   self.end_headers();self.wfile.write(body);return
  if path in ('/api/instagram/status','/api/instagram/media','/api/instagram/overview'):
   if not monitor.valid_secret(self.headers.get('X-Monitor-Secret')):return self.reply({'error':'Acesso operacional necessário'},403)
   try:return self.reply(instagram.overview() if path.endswith('/overview') else instagram.status() if path.endswith('/status') else instagram.media())
   except ValueError as error:return self.reply({'error':str(error)},400)
   except Exception:return self.reply({'error':'Instagram indisponível; confira token e permissões.'},502)
  return super().do_GET()
 def setup(self):
  super().setup();self.connection.settimeout(20)
 def end_headers(self):
  self.send_header('X-Content-Type-Options','nosniff');self.send_header('Referrer-Policy','no-referrer');self.send_header('X-Frame-Options','DENY');super().end_headers()
 def do_POST(self):
  if self.headers.get('Origin') not in (None,'http://127.0.0.1:8765','http://localhost:8765','http://127.0.0.1:5173','http://localhost:5173'):return self.reply({'error':'Origem inválida'},403)
  if self.path=='/api/instagram/hashtags':
   if not monitor.valid_secret(self.headers.get('X-Monitor-Secret')):return self.reply({'error':'Acesso operacional necessário'},403)
   try:
    import json
    n=int(self.headers.get('Content-Length','0'))
    if not 0<n<=1024:raise ValueError('Entrada inválida.')
    data=json.loads(self.rfile.read(n))
    if not isinstance(data,dict):raise ValueError('Entrada inválida.')
    return self.reply(instagram.hashtags(data.get('hashtag')))
   except ValueError as error:return self.reply({'error':str(error)},400)
   except Exception:return self.reply({'error':'Pesquisa de hashtags indisponível.'},502)
  if self.path=='/api/instagram/start':
   if not monitor.valid_secret(self.headers.get('X-Monitor-Secret')):return self.reply({'error':'Acesso operacional necessário'},403)
   try:
    url,_,_=instagram.begin();return self.reply({'url':url})
   except ValueError as error:return self.reply({'error':str(error)},400)
  if self.path in ('/api/ai','/api/persistent-ai'):return self.reply({'error':'Use RAG autenticado'},403)
  if self.path in ('/api/check','/api/aggregate') and not monitor.valid_secret(self.headers.get('X-Monitor-Secret')):return self.reply({'error':'Acesso operacional necessário'},403)
  return super().do_POST()
 def list_directory(self,path):return self.reply({'error':'Não encontrado'},404)
if __name__=='__main__':
 logging.basicConfig(level=logging.INFO);m=monitor.Monitor(Path(__file__).parent/'monitor.sqlite3');stop=threading.Event();server=ThreadingHTTPServer(('127.0.0.1',8765),Handler);server.monitor=m
 if os.getenv('MONITOR_SCHEDULER')=='true':threading.Thread(target=monitor.schedule,args=(m,stop,max(60,int(os.getenv('MONITOR_INTERVAL_SECONDS','900')))),daemon=True).start()
 try:server.serve_forever()
 finally:stop.set();server.server_close()
