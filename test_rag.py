import os,unittest,rag,uuid
from unittest.mock import Mock,patch
class RagTest(unittest.TestCase):
 def setUp(self):
  self.env=patch.dict(os.environ,{'SM_WRITE_SECRET':'test-only-'*5});self.env.start();self.addCleanup(self.env.stop)
  self.data={'company_id':str(uuid.uuid4()),'consent_id':str(uuid.uuid4()),'text':'tenis','intent':'compra'}
  self.consent={'adult_confirmed':True,'consent':True}
  self.product={'id':str(uuid.uuid4()),'name':'Tênis','description':'Esportivo','price':'99.00','stock':1,'similarity':.8}
 def test_vector(self):self.assertAlmostEqual(sum(x*x for x in rag.vector([1]*768)),1)
 def test_dimension(self):
  with self.assertRaises(ValueError):rag.vector([1])
 def test_zero(self):
  with self.assertRaises(ValueError):rag.vector([0]*768)
 def test_score(self):self.assertGreater(rag.score('compra'),rag.score('pesquisa'))
 def test_block(self):
  e=Mock();self.assertEqual(rag.analyze(self.data,'token',Mock(return_value=[]),e)['status'],'blocked');e.assert_not_called()
 def test_no_match(self):
  self.assertEqual(rag.analyze(self.data,'token',Mock(side_effect=[[self.consent],[]]),Mock(return_value=[1]*768))['status'],'no_match')
 def test_retrieval(self):
  saved={'status':'pending_human_approval','lead_score':90,'provenance':{'source':'socialmatch-backend'}}
  api=Mock(side_effect=[[self.consent],[self.product],[self.consent],saved]);runner=Mock(return_value={'status':'pending_human_approval','recommendation':{'product_ids':[self.product['id']]}})
  self.assertEqual(rag.analyze(self.data,'token',api,Mock(return_value=[1]*768),runner),saved)
  self.assertEqual(runner.call_args.args[0]['catalog'][0]['price'],'99.00')
  payload=api.call_args.args[3];self.assertEqual(payload['p_result']['catalog_snapshot'][0]['description'],'Esportivo');self.assertEqual(len(payload['p_write_secret']),50)
 def test_unknown_selected_product_never_persists(self):
  api=Mock(side_effect=[[self.consent],[self.product],[self.consent]])
  with self.assertRaises(ValueError):rag.analyze(self.data,'token',api,Mock(return_value=[1]*768),Mock(return_value={'status':'pending_human_approval','recommendation':{'product_ids':['unknown']}}))
  self.assertEqual(api.call_count,3)
 def test_atomic_write_failure_is_not_reported_as_success(self):
  api=Mock(side_effect=[[self.consent],[self.product],[self.consent],ValueError('Catálogo alterado')])
  with self.assertRaisesRegex(ValueError,'Catálogo alterado'):rag.analyze(self.data,'token',api,Mock(return_value=[1]*768),Mock(return_value={'status':'pending_human_approval','recommendation':{'product_ids':[self.product['id']]}}))
 def test_retry_request_id_is_forwarded(self):
  self.data['request_id']=str(uuid.uuid4());api=Mock(side_effect=[[self.consent],[self.product],[self.consent],{'status':'pending_human_approval'}])
  rag.analyze(self.data,'token',api,Mock(return_value=[1]*768),Mock(return_value={'status':'pending_human_approval','recommendation':{'product_ids':[self.product['id']]}}))
  self.assertEqual(api.call_args.args[3]['p_request'],self.data['request_id'])
