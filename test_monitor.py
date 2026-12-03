import unittest,tempfile,os,uuid,sqlite3
from unittest.mock import patch
from pathlib import Path
import monitor
class TestMonitor(unittest.TestCase):
 def setUp(self):
  self.tmp=tempfile.TemporaryDirectory();self.addCleanup(self.tmp.cleanup)
  self.m=monitor.Monitor(Path(self.tmp.name)/'db',lambda p,c:{'status':'ok','count':3,'topics':{'Moda':2},'raw':'private'},lambda d,t:{'status':'pending_human_approval'})
  self.data={k:str(uuid.uuid4()) for k in ('event_id','company_id','consent_id')};self.data['text']='Quero tênis'
 def test_poll(self):self.assertEqual(len(self.m.poll()),5)
 def test_connection_closed(self):
  with self.m.connect() as connection:
   connection.execute('select 1')
  with self.assertRaises(sqlite3.ProgrammingError):connection.execute('select 1')
 def test_transaction_rollback_and_close(self):
  with self.assertRaises(RuntimeError):
   with self.m.connect() as connection:
    connection.execute('insert into events values(?,?,?)',('rollback',0,'processing'))
    raise RuntimeError('abort')
  with self.assertRaises(sqlite3.ProgrammingError):connection.execute('select 1')
  with self.m.connect() as connection:
   self.assertEqual(connection.execute('select count(*) from events').fetchone()[0],0)
 def test_secret_unicode(self):
  with patch.dict(os.environ,{'MONITOR_WEBHOOK_SECRET':'a'*32}):self.assertFalse(monitor.valid_secret('inválido'))
  with patch.dict(os.environ,{'MONITOR_WEBHOOK_SECRET':'á'*32}):self.assertTrue(monitor.valid_secret('á'*32))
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
