import unittest
from unittest.mock import Mock
import rag

class IntelligenceTests(unittest.TestCase):
 def test_classification(self):
  self.assertEqual(rag.classify_intent('Quero comprar uma camisa',lambda *_:{'intent':'compra'}),'compra')
 def test_invalid_classification(self):
  with self.assertRaises(ValueError):
   rag.classify_intent('texto',lambda *_:{'intent':'invalid'})
 def test_block_before_ai(self):
  classifier=Mock()
  result=rag.analyze({'company_id':'00000000-0000-4000-8000-000000000001','consent_id':'00000000-0000-4000-8000-000000000002','text':'camisa','intent':'auto'},'token',api=lambda *_:[],classifier=classifier)
  self.assertEqual(result['status'],'blocked')
  classifier.assert_not_called()
 def test_revocation_after_classification(self):
  classifier=Mock(return_value='compra')
  embedding=Mock()
  api=Mock(side_effect=[[{'adult_confirmed':True,'consent':True}],[]])
  result=rag.analyze({'company_id':'00000000-0000-4000-8000-000000000001','consent_id':'00000000-0000-4000-8000-000000000002','text':'camisa','intent':'auto'},'token',api=api,classifier=classifier,embedding=embedding)
  self.assertEqual(result['status'],'blocked')
  embedding.assert_not_called()
