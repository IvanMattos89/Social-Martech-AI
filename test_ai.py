import unittest,ai
from unittest.mock import patch
from contextlib import contextmanager
class Tests(unittest.TestCase):
 def setUp(self):self.data={'adult_confirmed':True,'consent':True,'text':'Quero correr','catalog':[{'id':'1','name':'Tênis','available':True}]}
 def test_block(self):self.data['consent']=False;self.assertEqual(ai.run(self.data,lambda *a:self.fail('called'))['status'],'blocked')
 def test_age(self):self.data['adult_confirmed']='true';self.assertEqual(ai.run(self.data)['status'],'blocked')
 def test_success(self):
  outputs=iter([{'interests':['corrida']},{'product_ids':['1']},{'approved':True}]);self.assertEqual(ai.run(self.data,lambda *a:next(outputs))['status'],'pending_human_approval')
 def test_unknown(self):
  outputs=iter([{}, {'product_ids':['999']}]);self.assertRaises(ValueError,ai.run,self.data,lambda *a:next(outputs))
 def test_reject(self):
  outputs=iter([{}, {'product_ids':['1']},{'approved':False}]);self.assertEqual(ai.run(self.data,lambda *a:next(outputs))['status'],'rejected')
 def test_no_match(self):
  outputs=iter([{}, {'product_ids':[]}]);self.assertEqual(ai.run(self.data,lambda *a:next(outputs))['status'],'no_match')
 def test_offer_uses_catalog_facts_instead_of_generated_claims(self):
  self.data['catalog'][0].update(price='99.90',description='Calçado esportivo')
  calls=[]
  outputs=iter([{'interests':['corrida']},{'product_ids':['1']},{'approved':True}])
  def model(role,state):calls.append(role);return next(outputs)
  result=ai.run(self.data,model)
  self.assertIn('R$ 99,90',result['offer']['message']);self.assertIn('Tênis',result['offer']['message']);self.assertEqual(len(calls),3)
 def test_gemini_malformed_response_is_value_error_not_index_error(self):
  import os
  @contextmanager
  def dummy(*a,**k):
   yield object()
  for payload in ({'candidates':[]},{'candidates':[{'content':{'parts':[{'text':'not json'}]}}]},{ }):
   with patch.dict(os.environ,{'GEMINI_API_KEY':'test-key'}),patch('ai.hardening.open_request',dummy),patch('ai.hardening.read_json',return_value=payload):
    with self.assertRaises(ValueError) as e:ai.gemini('role',{})
    self.assertEqual(str(e.exception),'Resposta inválida do Gemini')
 def test_muse_returns_parsed_json(self):
  import os,json
  from unittest.mock import Mock
  seen=[]
  @contextmanager
  def fake_open(req,*a,**k):
   seen.append(json.loads(req.data.decode()))
   yield object()
  payload={'choices':[{'message':{'content':'{"interests":["corrida"]}'}}]}
  with patch.dict(os.environ,{'MODEL_API_KEY':'test-key','AI_PROVIDER':'muse'}),patch('ai.hardening.open_request',fake_open),patch('ai.hardening.read_json',return_value=payload):
   self.assertEqual(ai.muse('role',{'text':'Quero correr'}),{'interests':['corrida']})
   self.assertEqual(seen[0]['model'],'muse-spark-1.3')
   self.assertEqual(seen[0]['response_format'],{'type':'json_object'})
   self.assertEqual(ai.generate('role',{'text':'x'}),{'interests':['corrida']})
 def test_muse_falls_back_when_json_mode_is_rejected(self):
  import os,json,urllib.error,io
  from unittest.mock import Mock
  calls={'n':0}
  @contextmanager
  def flaky(req,*a,**k):
   calls['n']+=1
   if calls['n']==1:
    raise urllib.error.HTTPError(req.full_url,400,'bad',{},io.BytesIO(b'{}'))
   yield object()
  payload={'choices':[{'message':{'content':'texto antes {"interests":["corrida"]} texto depois'}}]}
  with patch.dict(os.environ,{'MODEL_API_KEY':'test-key'}),patch('ai.hardening.open_request',flaky),patch('ai.hardening.read_json',return_value=payload):
   self.assertEqual(ai.muse('role',{}),{'interests':['corrida']})
   self.assertEqual(calls['n'],2)
 def test_muse_malformed_response_is_value_error(self):
  import os
  @contextmanager
  def dummy(*a,**k):
   yield object()
  for payload in ({'choices':[]},{'choices':[{'message':{'content':'not json'}}]},{ }):
   with patch.dict(os.environ,{'MODEL_API_KEY':'test-key'}),patch('ai.hardening.open_request',dummy),patch('ai.hardening.read_json',return_value=payload):
    with self.assertRaises(ValueError) as e:ai.muse('role',{})
    self.assertEqual(str(e.exception),'Resposta inválida do Muse')
 def test_muse_requires_key_and_provider_is_validated(self):
  import os
  with patch.dict(os.environ,{},clear=True):
   with self.assertRaises(ValueError):ai.muse('role',{})
   self.assertEqual(ai.provider(),'gemini')
  with patch.dict(os.environ,{'AI_PROVIDER':'outro'}):
   with self.assertRaises(ValueError):ai.provider()
  with patch.dict(os.environ,{'AI_PROVIDER':'MUSE'}):
   self.assertEqual(ai.provider(),'muse')
   self.assertEqual(ai.model_name(),'muse-spark-1.3')
