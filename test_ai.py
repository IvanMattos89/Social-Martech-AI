import unittest,ai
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
