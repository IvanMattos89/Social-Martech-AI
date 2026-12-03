import unittest,rag,uuid
from unittest.mock import Mock
class RagTest(unittest.TestCase):
 def test_vector(self):self.assertAlmostEqual(sum(x*x for x in rag.vector([1]*768)),1)
 def test_dimension(self):
  with self.assertRaises(ValueError):rag.vector([1])
 def test_zero(self):
  with self.assertRaises(ValueError):rag.vector([0]*768)
 def test_score(self):self.assertGreater(rag.score('compra'),rag.score('pesquisa'))
 def test_block(self):
  e=Mock(); self.assertEqual(rag.analyze({'company_id':str(uuid.uuid4()),'consent_id':str(uuid.uuid4())},'token',Mock(return_value=[]),e)['status'],'blocked');e.assert_not_called()
 def test_no_match(self):
  d={'company_id':str(uuid.uuid4()),'consent_id':str(uuid.uuid4()),'text':'tenis'}; self.assertEqual(rag.analyze(d,'token',Mock(side_effect=[[{'adult_confirmed':True,'consent':True}],[]]),Mock(return_value=[1]*768))['status'],'no_match')
 def test_retrieval(self):
  d={'company_id':str(uuid.uuid4()),'consent_id':str(uuid.uuid4()),'text':'tenis','intent':'compra'}; a={'adult_confirmed':True,'consent':True}; p={'id':'p','name':'Tênis','stock':1,'similarity':.8}; api=Mock(side_effect=[[a],[p],[a],[],[],[]]); runner=Mock(return_value={'status':'pending_human_approval'}); r=rag.analyze(d,'token',api,Mock(return_value=[1]*768),runner);self.assertEqual(r['lead_score'],90);self.assertEqual(runner.call_args.args[0]['catalog'][0]['id'],'p')
