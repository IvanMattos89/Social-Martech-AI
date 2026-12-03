import unittest,db,io,urllib.error,os
from unittest.mock import Mock,patch
ID='12345678-1234-1234-1234-123456789abc'
class DBTests(unittest.TestCase):
 def test_blocked(self):
  api=Mock(return_value=[]); runner=Mock();self.assertEqual(db.analyze({'company_id':ID,'consent_id':ID},'token',runner,api)['status'],'blocked');runner.assert_not_called()
 def test_persist(self):
  api=Mock(side_effect=[[{'adult_confirmed':True,'consent':True}],[{'id':ID,'name':'Tênis'}],[{'adult_confirmed':True,'consent':True}],[]]); runner=Mock(return_value={'status':'pending_human_approval'});db.analyze({'company_id':ID,'consent_id':ID,'text':'Tênis'},'token',runner,api);self.assertEqual(api.call_count,4);self.assertEqual(api.call_args.args[2],'POST')
 def test_invalid_id(self):
  with self.assertRaises(ValueError):db.uid('bad')
 def test_no_consent(self):
  api=Mock(return_value=[{'adult_confirmed':True,'consent':False}]); runner=Mock();self.assertEqual(db.analyze({'company_id':ID,'consent_id':ID},'token',runner,api)['status'],'blocked');runner.assert_not_called()
 def test_catalog_error_is_safe_and_actionable(self):
  body=io.BytesIO('{"message":"Catálogo alterado: execute nova análise"}'.encode())
  error=urllib.error.HTTPError('https://example.supabase.co',400,'bad',{},body)
  with patch.dict(os.environ,{'SUPABASE_URL':'https://example.supabase.co','SUPABASE_PUBLISHABLE_KEY':'sb_publishable_test'}),patch('hardening.open_request',side_effect=error):
   with self.assertRaisesRegex(ValueError,'^Catálogo alterado$'):db.call('/rest/v1/rpc/test','token','POST',{})
  self.assertTrue(body.closed)
