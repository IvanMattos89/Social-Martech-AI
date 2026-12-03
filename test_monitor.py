import unittest,tempfile,os,uuid
from unittest.mock import patch
from pathlib import Path
import monitor
class TestMonitor(unittest.TestCase):
 def setUp(self):
  self.tmp=tempfile.TemporaryDirectory();self.addCleanup(self.tmp.cleanup)
  self.m=monitor.Monitor(Path(self.tmp.name)/'db',lambda p,c:{'status':'ok','count':3,'topics':{'Moda':2},'raw':'private'},lambda d,t:{'status':'pending_human_approval'})
  self.data={k:str(uuid.uuid4()) for k in ('event_id','company_id','consent_id')};self.data['text']='Quero tênis'
 def test_poll(self):self.assertEqual(len(self.m.poll()),5)
 def test_no_raw(self):self.m.poll();self.assertNotIn('raw',self.m.latest()['YouTube'])
 def test_block(self):
  with patch('monitor.rag.authorized',return_value=False):self.assertEqual(self.m.event(self.data,'token')['status'],'blocked')
 def test_duplicate(self):
  with patch('monitor.rag.authorized',return_value=True):
   self.assertEqual(self.m.event(self.data,'token')['status'],'pending_human_approval');self.assertEqual(self.m.event(self.data,'token')['status'],'duplicate')
 def test_secret(self):
  with patch.dict(os.environ,{'MONITOR_WEBHOOK_SECRET':'a'*32}):self.assertTrue(monitor.valid_secret('a'*32));self.assertFalse(monitor.valid_secret('b'*32))
 def test_failure(self):
  self.m.runner=lambda *a:1/0
  with patch('monitor.rag.authorized',return_value=True):self.assertEqual(self.m.event(self.data,'token')['status'],'failed_review_required')
