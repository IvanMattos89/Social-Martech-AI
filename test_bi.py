import unittest,tempfile, pathlib
import bi,monitor
class BI(unittest.TestCase):
 def test_empty(self): self.assertIsNone(bi.summarize([],[],[])['roi'])
 def test_roi(self): self.assertEqual(bi.summarize([],[],[{'revenue':'150','cost':'100'}])['roi'],50)
 def test_conversion(self): self.assertEqual(bi.summarize([{'stage':'convertido'},{'stage':'novo'}],[],[])['conversion_rate'],50)
 def test_zero_cost(self): self.assertIsNone(bi.summarize([],[],[{'revenue':100,'cost':0}])['roi'])
 def test_dates(self):
  with self.assertRaises(ValueError):bi.dates('2026-12-02','2026-12-01')
 def test_denied(self):
  with self.assertRaises(PermissionError):bi.report({'company_id':'00000000-0000-0000-0000-000000000001','start':'2026-12-01','end':'2026-12-02'},'token',lambda *a:[])
 def test_scope(self):
  calls=[]
  def api(path,token):
   calls.append(path);return [{'id':1}] if 'sm_companies' in path else []
  c='00000000-0000-0000-0000-000000000001';bi.report({'company_id':c,'start':'2026-12-01','end':'2026-12-02'},'token',api);self.assertTrue(all(c in x for x in calls));self.assertIn('2026-12-03',calls[-1])
 def test_trends(self):
  with tempfile.TemporaryDirectory() as d:
   m=monitor.Monitor(pathlib.Path(d)/'m.db');self.assertEqual(bi.trends(m),[])
 def test_csv(self):self.assertIn('roi;',bi.export_csv({'metrics':{'roi':None}}))
if __name__=='__main__':unittest.main()
