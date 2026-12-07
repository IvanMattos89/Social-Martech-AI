import hardening
import os,json,urllib.request,urllib.parse,urllib.error
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from pathlib import Path
from collections import Counter
import ai
import db
import rag
import re
import social_public
ROOT=Path(__file__).parent
for line in (ROOT/'.env').read_text().splitlines() if (ROOT/'.env').exists() else []:
 if line.strip() and not line.startswith('#') and '=' in line:
  k,v=line.split('=',1); os.environ.setdefault(k.strip(),v.strip())
E=os.environ.get
PLATFORMS=['Instagram','Facebook','YouTube','TikTok','Threads','X','Snapchat','Discord','Reddit','Twitch','Pinterest','Telegram','WhatsApp','LinkedIn','Bluesky']
# Only fixed official hosts; no profile discovery or unsolicited messaging.
def spec(name):
 q=urllib.parse.quote
 version=E('META_VERSION','v25.0')
 token=E('META_TOKEN','')
 specs={
 'Instagram':('https://graph.facebook.com/'+version+'/'+q(E('INSTAGRAM_MEDIA_ID',''),safe='')+'/comments',{'fields':'text','limit':25},{'Authorization':'Bearer '+token},['META_TOKEN','INSTAGRAM_MEDIA_ID']),
 'Facebook':('https://graph.facebook.com/'+version+'/'+q(E('FACEBOOK_POST_ID',''),safe='')+'/comments',{'fields':'message','limit':25},{'Authorization':'Bearer '+token},['META_TOKEN','FACEBOOK_POST_ID']),
 'YouTube':('https://www.googleapis.com/youtube/v3/commentThreads',{'part':'snippet','videoId':E('YOUTUBE_VIDEO_ID',''),'maxResults':25,'textFormat':'plainText','key':E('YOUTUBE_API_KEY','')},{},['YOUTUBE_VIDEO_ID','YOUTUBE_API_KEY']),
 'TikTok':('https://open.tiktokapis.com/v2/user/info/',{'fields':'open_id,display_name'},{'Authorization':'Bearer '+E('TIKTOK_TOKEN','')},['TIKTOK_TOKEN']),
 'Threads':('https://graph.threads.net/v1.0/me/threads',{'fields':'text','limit':25},{'Authorization':'Bearer '+E('THREADS_TOKEN','')},['THREADS_TOKEN']),
 'X':('https://api.x.com/2/users/me',{}, {'Authorization':'Bearer '+E('X_TOKEN','')},['X_TOKEN']),
 'Discord':('https://discord.com/api/v10/users/@me',{}, {'Authorization':'Bot '+E('DISCORD_TOKEN','')},['DISCORD_TOKEN']),
 'Reddit':('https://oauth.reddit.com/api/v1/me',{}, {'Authorization':'Bearer '+E('REDDIT_TOKEN',''),'User-Agent':'SocialMatchAI/0.2'},['REDDIT_TOKEN']),
 'Twitch':('https://api.twitch.tv/helix/users',{}, {'Authorization':'Bearer '+E('TWITCH_TOKEN',''),'Client-Id':E('TWITCH_CLIENT_ID','')},['TWITCH_TOKEN','TWITCH_CLIENT_ID']),
 'Pinterest':('https://api.pinterest.com/v5/user_account',{}, {'Authorization':'Bearer '+E('PINTEREST_TOKEN','')},['PINTEREST_TOKEN']),
 'Telegram':('https://api.telegram.org/bot'+E('TELEGRAM_TOKEN','')+'/getMe',{}, {},['TELEGRAM_TOKEN']),
 'WhatsApp':('https://graph.facebook.com/'+version+'/'+q(E('WHATSAPP_PHONE_ID',''),safe=''),{'fields':'verified_name'},{'Authorization':'Bearer '+token},['META_TOKEN','WHATSAPP_PHONE_ID']),
 'LinkedIn':('https://api.linkedin.com/v2/userinfo',{}, {'Authorization':'Bearer '+E('LINKEDIN_TOKEN','')},['LINKEDIN_TOKEN']),
 'Bluesky':('https://public.api.bsky.app/xrpc/app.bsky.feed.getAuthorFeed',{'actor':E('BLUESKY_ACTOR',''),'limit':25},{},['BLUESKY_ACTOR'])}
 return specs.get(name)
def request(url,params,headers):
 req=urllib.request.Request(url+('?' + urllib.parse.urlencode(params) if params else ''),headers={'Accept':'application/json',**headers})
 with hardening.open_request(req,timeout=12) as r: return hardening.read_json(r)
def texts(name,data):
 if name=='YouTube': return [x['snippet']['topLevelComment']['snippet']['textDisplay'] for x in data.get('items',[])]
 if name in ('Instagram','Facebook','Threads'): return [x.get('text',x.get('message','')) for x in data.get('data',[])]
 if name=='Bluesky': return [x.get('post',{}).get('record',{}).get('text','') for x in data.get('feed',[])]
 return []
def aggregate(items):
 patterns={'Esportes':r'corrid|correr|treino|esport','Tecnologia':r'tecnologia|software|programação|automação|inteligência artificial','Moda':r'moda|roupa|camisa','Jardinagem':r'plant|jardin|horta'}
 return {k:sum(bool(re.search(p,t,re.I)) for t in items) for k,p in patterns.items()}
def check(name,collect=False):
 s=spec(name)
 if not s:return {'status':'planejado','detail':'Snap Kit exige implementação OAuth específica; sem conector nesta versão.'}
 url,params,headers,keys=s
 missing=[k for k in keys if not E(k)]
 if missing:return {'status':'pendente','detail':'Configurar '+', '.join(missing)}
 if collect and name not in ('Instagram','Facebook','YouTube','Threads','Bluesky'):return {'status':'limitado','detail':'Somente teste de autenticação disponível.'}
 if collect and E('ALLOW_AGGREGATE_COLLECTION')!='true':return {'status':'bloqueado','detail':'Habilite coleta somente após validar finalidade e termos da plataforma.'}
 try:
  data=request(url,params,headers)
  if collect:
   items=texts(name,data);return {'status':'ok','count':len(items),'topics':aggregate(items),'detail':'Somente contagens agregadas; nenhum perfil armazenado.'}
  return {'status':'ok','detail':'Endpoint respondeu; não comprova autorização para outros recursos.'}
 except urllib.error.HTTPError as ex:return {'status':'erro','transient':ex.code in (429,500,502,503,504),'detail':f'HTTP {ex.code}: verificar credenciais, permissões e limites.'}
 except Exception:return {'status':'erro','transient':True,'detail':'Falha de conexão ou resposta inválida.'}
class Handler(SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(ROOT/'public'),**kw)
 def end_headers(self):
  self.send_header('X-Content-Type-Options','nosniff');self.send_header('Referrer-Policy','no-referrer');self.send_header('X-Frame-Options','DENY');super().end_headers()
 def do_GET(self):
  if self.path.partition('?')[0]=='/api/social/search':
   try:
    if len(self.path)>1800:raise ValueError('Pesquisa muito longa.')
    params=urllib.parse.parse_qs(self.path.partition('?')[2],keep_blank_values=True,max_num_fields=6)
    if any(len(values)!=1 for values in params.values()):raise ValueError('Parâmetros duplicados.')
    return self.reply(social_public.search(params.get('q',['moda masculina'])[0],params.get('days',['30'])[0],params.get('tags',[''])[0],self.client_address[0]))
   except ValueError as error:return self.reply({'error':str(error)},400)
   except social_public.BusyError as error:return self.reply({'error':str(error)},429)
   except Exception:return self.reply({'error':'Pesquisa pública temporariamente indisponível. Tente novamente.'},503)
  if self.path=='/api/platforms':return self.reply({'platforms':PLATFORMS})
  if self.path=='/api/client-config':
   url=E('SUPABASE_URL','').rstrip('/');key=E('SUPABASE_PUBLISHABLE_KEY','')
   return self.reply({'url':url,'key':key} if re.fullmatch(r'https://[a-z0-9-]+\.supabase\.co',url) and hardening.publishable(key) else {})
  if self.path=='/api/capabilities':return self.reply({'gemini':bool(E('GEMINI_API_KEY')),'muse':bool(E('MODEL_API_KEY')),'ai_provider':E('AI_PROVIDER','gemini'),'database':bool(E('SUPABASE_URL') and E('SUPABASE_PUBLISHABLE_KEY')),'writer':len(E('SM_WRITE_SECRET',''))>=32,'monitor':len(E('MONITOR_WEBHOOK_SECRET',''))>=32,'collection':E('ALLOW_AGGREGATE_COLLECTION')=='true'})
  if self.path.startswith('/api/'):return self.reply({'error':'Rota inexistente'},404)
  return super().do_GET()
 def do_POST(self):
  if not hardening.origin_allowed(self.headers.get('Origin')):return self.reply({'error':'Origem inválida'},403)
  if hardening.rate_limited(self.client_address[0]):
   return self.reply({'error':'Limite temporário de consultas. Aguarde um minuto e tente novamente.'},429)
  if self.path in ('/api/ai','/api/check','/api/aggregate') and not hardening.valid_secret(self.headers.get('X-Monitor-Secret')):
   return self.reply({'error':'Acesso operacional necessário'},403)
  if self.path in ('/api/rag','/api/index-product'):
   try:
    token=self.headers.get('Authorization','')
    if not token.startswith('Bearer '):return self.reply({'error':'Login necessário'},401)
    n=int(self.headers.get('Content-Length','0'))
    if not 0<n<32000:raise ValueError()
    data=json.loads(self.rfile.read(n))
    return self.reply((rag.analyze if self.path=='/api/rag' else rag.index_product)(data,token[7:]))
   except ValueError as error:
    if str(error) in ('Catálogo alterado','Consentimento indisponível'):return self.reply({'error':str(error)},409)
    return self.reply({'error':'Falha na operação RAG; verifique configuração e permissões'},400)
   except Exception:return self.reply({'error':'Falha na operação RAG; verifique configuração e permissões'},400)
  if self.path=='/api/persistent-ai':
   try:
    token=self.headers.get('Authorization','')
    if not token.startswith('Bearer '):return self.reply({'error':'Login necessário'},401)
    n=int(self.headers.get('Content-Length','0'))
    if not 0<n<32000:raise ValueError()
    return self.reply(db.analyze(json.loads(self.rfile.read(n)),token[7:],ai.run))
   except Exception:return self.reply({'error':'Análise ou persistência indisponível'},400)
  if self.path=='/api/ai':
   try:
    n=int(self.headers.get('Content-Length','0'))
    if not 0<n<32000: raise ValueError()
    return self.reply(ai.run(json.loads(self.rfile.read(n))))
   except Exception: return self.reply({'error':'Análise indisponível ou entrada inválida; verifique configuração Gemini.'},400)
  if self.path not in ('/api/check','/api/aggregate'):return self.reply({'error':'Rota inexistente'},404)
  try:
   n=int(self.headers.get('Content-Length','0'));
   if not 0<n<4096:raise ValueError() 
   name=json.loads(self.rfile.read(n))['platform']
   if name not in PLATFORMS:raise ValueError()
  except Exception:return self.reply({'error':'Entrada inválida'},400)
  return self.reply(check(name,self.path.endswith('aggregate')))
 def reply(self,data,status=200):
  b=json.dumps(data,ensure_ascii=False).encode();self.send_response(status);self.send_header('Content-Type','application/json; charset=utf-8');self.send_header('Cache-Control','no-store');self.end_headers();self.wfile.write(b)
if __name__=='__main__':ThreadingHTTPServer(('127.0.0.1',8765),Handler).serve_forever()
