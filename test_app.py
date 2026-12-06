import unittest
from unittest.mock import patch
import app
class Tests(unittest.TestCase):
 def test_missing(self):
  with patch.dict(app.os.environ,{},clear=True):self.assertEqual(app.check('YouTube')['status'],'pendente')
 def test_snap(self):self.assertEqual(app.check('Snapchat')['status'],'planejado')
 def test_block(self):
  with patch.dict(app.os.environ,{'BLUESKY_ACTOR':'example.com'},clear=True):self.assertEqual(app.check('Bluesky',True)['status'],'bloqueado')
 def test_aggregate(self):self.assertEqual(app.aggregate(['Quero correr','moda'])['Esportes'],1)
 def test_mock(self):
  with patch.dict(app.os.environ,{'BLUESKY_ACTOR':'example.com','ALLOW_AGGREGATE_COLLECTION':'true'},clear=True),patch('app.request',return_value={'feed':[{'post':{'record':{'text':'moda'}}}]}):self.assertEqual(app.check('Bluesky',True)['topics']['Moda'],1)
 def test_specs(self):self.assertEqual(sum(app.spec(n) is not None for n in app.PLATFORMS),14)
 def test_error_transient_only_for_retryable_status(self):
  import urllib.error
  def http_error(code):
   return urllib.error.HTTPError('https://example.com',code,'error',{},None)
  env={'BLUESKY_ACTOR':'example.com','ALLOW_AGGREGATE_COLLECTION':'true'}
  with patch.dict(app.os.environ,env,clear=True),patch('app.request',side_effect=http_error(401)):
   self.assertEqual(app.check('Bluesky',True),{'status':'erro','transient':False,'detail':'HTTP 401: verificar credenciais, permissões e limites.'})
  with patch.dict(app.os.environ,env,clear=True),patch('app.request',side_effect=http_error(503)):
   self.assertTrue(app.check('Bluesky',True)['transient'])
  with patch.dict(app.os.environ,env,clear=True),patch('app.request',side_effect=ConnectionError('down')):
   self.assertTrue(app.check('Bluesky',True)['transient'])
if __name__=='__main__':unittest.main()
