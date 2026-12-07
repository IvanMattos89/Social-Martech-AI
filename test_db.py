import unittest,db,io,urllib.error,os
from unittest.mock import Mock,patch
ID='12345678-1234-1234-1234-123456789abc'
class DBTests(unittest.TestCase):
 def test_blocked(self):
  api=Mock(return_value=[]); runner=Mock();self.assertEqual(db.analyze({'company_id':ID,'consent_id':ID},'token',runner,api)['status'],'blocked');runner.assert_not_called()
 def test_persist(self):
  saved={'status':'pending_human_approval','lead_score':90}
  api=Mock(side_effect=[[{'adult_confirmed':True,'consent':True}],[{'id':ID,'name':'Tênis','description':'Calçado','price':'99.00'}],saved]); runner=Mock(return_value={'status':'pending_human_approval','recommendation':{'product_ids':[ID]},'offer':{'message':'Tênis'}})
  with patch.dict(os.environ,{'SM_WRITE_SECRET':'x'*32}):
   self.assertEqual(db.analyze({'company_id':ID,'consent_id':ID,'text':'Tênis','request_id':ID},'token',runner,api),saved)
  self.assertEqual(api.call_count,3);self.assertEqual(api.call_args.args[0],'/rest/v1/rpc/sm_record_recommendation');self.assertEqual(api.call_args.args[2],'POST');self.assertEqual(api.call_args.args[3]['p_request'],ID)
 def test_same_request_id_is_idempotent(self):
  saved={'status':'pending_human_approval'}
  def api(path,token,method='GET',payload=None):
   if path.startswith('/rest/v1/sm_consents'):return [{'adult_confirmed':True,'consent':True}]
   if path.startswith('/rest/v1/sm_products'):return [{'id':ID,'name':'Tênis','description':'Calçado','price':'99.00'}]
   return saved
  runner=Mock(return_value={'status':'pending_human_approval','recommendation':{'product_ids':[ID]},'offer':{'message':'Tênis'}})
  calls=[]
  def tracking(path,token,method='GET',payload=None):
   if method=='POST':calls.append(payload)
   return api(path,token,method,payload)
  with patch.dict(os.environ,{'SM_WRITE_SECRET':'x'*32}):
   db.analyze({'company_id':ID,'consent_id':ID,'text':'Tênis','request_id':ID},'token',runner,tracking)
   db.analyze({'company_id':ID,'consent_id':ID,'text':'Tênis','request_id':ID},'token',runner,tracking)
  self.assertEqual(calls[0]['p_request'],calls[1]['p_request'])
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
