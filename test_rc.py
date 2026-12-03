import unittest, threading, urllib.request, urllib.error, tempfile, os, json
from http.server import ThreadingHTTPServer
from unittest.mock import patch
from pathlib import Path
import server_rc, monitor
class Integration(unittest.TestCase):
 def setUp(self):
  self.tmp=tempfile.TemporaryDirectory();self.server=ThreadingHTTPServer(('127.0.0.1',0),server_rc.Handler);self.server.monitor=monitor.Monitor(Path(self.tmp.name)/'test.db');self.thread=threading.Thread(target=self.server.serve_forever,daemon=True);self.thread.start();self.url='http://127.0.0.1:'+str(self.server.server_port)
 def tearDown(self):
  self.server.shutdown();self.server.server_close();self.thread.join();self.tmp.cleanup()
 def test_health(self):
  with urllib.request.urlopen(self.url+'/healthz') as r:self.assertEqual(json.load(r),{'status':'ok'})
 def test_legacy_hidden(self):
  with self.assertRaises(urllib.error.HTTPError) as e:urllib.request.urlopen(self.url+'/demo.html')
  self.assertEqual(e.exception.code,404)
  e.exception.close()
 def test_origin(self):
  with patch.dict(os.environ,{'PUBLIC_ORIGIN':'https://staging.example'}):
   for origin,code in [('https://evil.example',403),('https://staging.example',401)]:
    with self.assertRaises(urllib.error.HTTPError) as e:urllib.request.urlopen(urllib.request.Request(self.url+'/api/rag',data=b'{}',headers={'Origin':origin}))
    self.assertEqual(e.exception.code,code)
    e.exception.close()
 def test_monitor_protected(self):
  with urllib.request.urlopen(self.url+'/api/platforms') as r:self.assertIn('platforms',json.load(r))
  with self.assertRaises(urllib.error.HTTPError) as e:urllib.request.urlopen(self.url+'/api/monitor/status')
  self.assertEqual(e.exception.code,401)
  e.exception.close()
