import urllib.request,json,os,re
class NoRedirect(urllib.request.HTTPRedirectHandler):
 def redirect_request(self,*args,**kwargs): return None
opener=urllib.request.build_opener(NoRedirect())
def open_request(req,timeout=20): return opener.open(req,timeout=timeout)
def publishable(key): return bool(re.fullmatch(r'sb_publishable_[A-Za-z0-9_-]+',key or ''))
def read_json(response,limit=2_000_000):
 raw=response.read(limit+1)
 if len(raw)>limit: raise ValueError('Resposta excede limite')
 return json.loads(raw) if raw else None
