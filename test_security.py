import unittest,threading,urllib.request,urllib.error,io
from http.server import ThreadingHTTPServer
from unittest.mock import Mock,patch
import hardening,server_v09,db,rag
class Security(unittest.TestCase):
 def test_key(self):
  for key in ('sb_secret_x','eyJlegacy','',None):self.assertFalse(hardening.publishable(key))
  self.assertTrue(hardening.publishable('sb_publishable_test'))
 def test_response_limit(self):
  with self.assertRaises(ValueError):hardening.read_json(io.BytesIO(b'12345'),4)
 def test_redirect(self):self.assertIsNone(hardening.NoRedirect().redirect_request(None,None,302,'',{},'https://example.com'))
 def test_revoked(self):
  uid='12345678-1234-1234-1234-123456789abc';a={'consent':True,'adult_confirmed':True};api=Mock(side_effect=[[a],[{'id':uid,'name':'x','price':'10.00','stock':1,'similarity':.9}],[]]);result=rag.analyze({'company_id':uid,'consent_id':uid,'text':'x'},'token',api,Mock(return_value=[1]*768),Mock(return_value={'status':'pending_human_approval'}));self.assertEqual(result['status'],'blocked');self.assertEqual(api.call_count,3)
 def test_http_guards(self):
  server=ThreadingHTTPServer(('127.0.0.1',0),server_v09.Handler);t=threading.Thread(target=server.serve_forever,daemon=True);t.start()
  try:
   base='http://127.0.0.1:'+str(server.server_port)
   for path,headers in [('/api/persistent-ai',{}),('/api/ai',{}),('/api/check',{}),('/api/bi',{'Origin':'https://example.com'})]:
    with self.assertRaises(urllib.error.HTTPError) as e:urllib.request.urlopen(urllib.request.Request(base+path,data=b'{}',headers=headers))
    self.assertEqual(e.exception.code,403);self.assertEqual(e.exception.headers['X-Content-Type-Options'],'nosniff')
    e.exception.close()
   with urllib.request.urlopen(base+'/api/platforms') as r:self.assertEqual(r.status,200)
  finally:server.shutdown();server.server_close();t.join()
 def test_security_headers_on_base_handler(self):
  import app
  server=ThreadingHTTPServer(('127.0.0.1',0),app.Handler);t=threading.Thread(target=server.serve_forever,daemon=True);t.start()
  try:
   with urllib.request.urlopen('http://127.0.0.1:'+str(server.server_port)+'/api/platforms') as r:
    self.assertEqual(r.headers['X-Content-Type-Options'],'nosniff');self.assertEqual(r.headers['X-Frame-Options'],'DENY');self.assertEqual(r.headers['Referrer-Policy'],'no-referrer')
  finally:server.shutdown();server.server_close();t.join()
 def test_public_origin_is_accepted_without_header_mutation(self):
  import os,app
  server=ThreadingHTTPServer(('127.0.0.1',0),app.Handler);t=threading.Thread(target=server.serve_forever,daemon=True);t.start()
  try:
   with patch.dict(os.environ,{'PUBLIC_ORIGIN':'https://staging.example'}):
    req=urllib.request.Request('http://127.0.0.1:'+str(server.server_port)+'/api/rag',data=b'{}',headers={'Origin':'https://staging.example'})
    with self.assertRaises(urllib.error.HTTPError) as e:urllib.request.urlopen(req)
    # 401 = origem aceita, falta o Bearer; 403 seria origem rejeitada.
    self.assertEqual(e.exception.code,401);e.exception.close()
  finally:server.shutdown();server.server_close();t.join()
 def test_ai_and_check_require_monitor_secret_on_base_handler(self):
  import os,app,json
  server=ThreadingHTTPServer(('127.0.0.1',0),app.Handler);t=threading.Thread(target=server.serve_forever,daemon=True);t.start()
  try:
   base='http://127.0.0.1:'+str(server.server_port)
   hardening.rate_limiter.clear()
   for path in ('/api/ai','/api/check'):
    with self.assertRaises(urllib.error.HTTPError) as e:urllib.request.urlopen(urllib.request.Request(base+path,data=b'{}'))
    self.assertEqual(e.exception.code,403);e.exception.close()
   with patch.dict(os.environ,{'MONITOR_WEBHOOK_SECRET':'a'*32}):
    req=urllib.request.Request(base+'/api/ai',data=b'{}',headers={'X-Monitor-Secret':'a'*32})
    with urllib.request.urlopen(req) as r:self.assertEqual(json.load(r)['status'],'blocked')
    req=urllib.request.Request(base+'/api/check',data=b'{}',headers={'X-Monitor-Secret':'a'*32})
    with self.assertRaises(urllib.error.HTTPError) as e:urllib.request.urlopen(req)
    self.assertEqual(e.exception.code,400);e.exception.close()
  finally:server.shutdown();server.server_close();t.join()
 def test_rate_limit_returns_429_after_configured_limit(self):
  import os,app
  server=ThreadingHTTPServer(('127.0.0.1',0),app.Handler);t=threading.Thread(target=server.serve_forever,daemon=True);t.start()
  try:
   hardening.rate_limiter.clear()
   with patch.dict(os.environ,{'SOCIALMATCH_RATE_LIMIT_PER_MINUTE':'3'}):
    codes=[]
    for _ in range(4):
     try:urllib.request.urlopen(urllib.request.Request('http://127.0.0.1:'+str(server.server_port)+'/api/rag',data=b'{}'))
     except urllib.error.HTTPError as e:codes.append(e.code);e.close()
    self.assertEqual(codes,[401,401,401,429])
  finally:hardening.rate_limiter.clear();server.shutdown();server.server_close();t.join()
 def test_client_config_only_exposes_publishable_values(self):
  import os,json
  server=ThreadingHTTPServer(('127.0.0.1',0),server_v09.Handler);t=threading.Thread(target=server.serve_forever,daemon=True);t.start()
  try:
   url='http://127.0.0.1:'+str(server.server_port)+'/api/client-config'
   with patch.dict(os.environ,{'SUPABASE_URL':'https://example.supabase.co','SUPABASE_PUBLISHABLE_KEY':'sb_publishable_test','GEMINI_API_KEY':'never-public','SM_WRITE_SECRET':'never-public'}):
    with urllib.request.urlopen(url) as response:self.assertEqual(json.load(response),{'url':'https://example.supabase.co','key':'sb_publishable_test'})
   with patch.dict(os.environ,{'SUPABASE_URL':'https://example.supabase.co','SUPABASE_PUBLISHABLE_KEY':'sb_secret_never_public'}):
    with urllib.request.urlopen(url) as response:self.assertEqual(json.load(response),{})
  finally:server.shutdown();server.server_close();t.join()
