import urllib.request,json,os,re
class NoRedirect(urllib.request.HTTPRedirectHandler):
 def redirect_request(self,*args,**kwargs): return None
opener=urllib.request.build_opener(NoRedirect())
def open_request(req,timeout=20): return opener.open(req,timeout=timeout)
def publishable(key): return bool(re.fullmatch(r'sb_publishable_[A-Za-z0-9_-]+',key or ''))
def allowed_origins():
 origins={'http://127.0.0.1:8765','http://localhost:8765','http://127.0.0.1:5173','http://localhost:5173'}
 public=(os.environ.get('PUBLIC_ORIGIN') or '').strip()
 if re.fullmatch(r'https?://[^/]+',public): origins.add(public)
 return origins
def origin_allowed(origin): return origin is None or origin in allowed_origins()
def read_json(response,limit=2_000_000):
 raw=response.read(limit+1)
 if len(raw)>limit: raise ValueError('Resposta excede limite')
 return json.loads(raw) if raw else None
