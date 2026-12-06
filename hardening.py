import urllib.request,json,os,re,threading,time,hmac
class NoRedirect(urllib.request.HTTPRedirectHandler):
 def redirect_request(self,*args,**kwargs): return None
opener=urllib.request.build_opener(NoRedirect())
def open_request(req,timeout=20): return opener.open(req,timeout=timeout)
def publishable(key): return bool(re.fullmatch(r'sb_publishable_[A-Za-z0-9_-]+',key or ''))
def valid_secret(value):
 secret=os.getenv('MONITOR_WEBHOOK_SECRET',''); return len(secret)>=32 and hmac.compare_digest(secret.encode('utf-8'),(value or '').encode('utf-8'))
def rate_limit_per_minute():
 try: return max(1,int(os.environ.get('SOCIALMATCH_RATE_LIMIT_PER_MINUTE','120')))
 except ValueError: return 120
class RateLimiter:
 def __init__(self): self.lock=threading.Lock(); self.hits={}
 def allow(self,ip,limit=None,window=60):
  limit=rate_limit_per_minute() if limit is None else limit; now=time.time()
  with self.lock:
   hits=[t for t in self.hits.get(ip,[]) if now-t<window]
   if len(hits)>=limit: self.hits[ip]=hits; return False
   hits.append(now); self.hits[ip]=hits; return True
 def clear(self):
  with self.lock: self.hits.clear()
rate_limiter=RateLimiter()
def rate_limited(ip): return not rate_limiter.allow(ip)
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
