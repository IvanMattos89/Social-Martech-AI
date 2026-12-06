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
 def test_poll_does_not_retry_permanent_error(self):
  calls=[]
  self.m.collector=lambda p,c: calls.append(p) or {'status':'erro','transient':False}
  self.m.poll();self.assertEqual(len(calls),5)
 def test_poll_retries_transient_error(self):
  calls=[]
  self.m.collector=lambda p,c: calls.append(p) or {'status':'erro','transient':True}
  with patch('monitor.time.sleep'):
   self.m.poll()
  self.assertEqual(len(calls),15)
 def test_connection_closed(self):
  with self.m.connect() as connection:
   connection.execute('select 1')
  with self.assertRaises(sqlite3.ProgrammingError):connection.execute('select 1')
 def test_transaction_rollback_and_close(self):
  with self.assertRaises(RuntimeError):
   with self.m.connect() as connection:
    connection.execute('insert into events(id,created,status) values(?,?,?)',('rollback',0,'processing'))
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
 def test_malformed_model_response_is_unavailable_not_failed_review(self):
  def boom(*a):raise ValueError('Resposta inválida do Gemini')
  self.m.runner=boom
  with patch('monitor.rag.authorized',return_value=True):self.assertEqual(self.m.event(self.data,'token')['status'],'unavailable')
 def test_reviewed_retry_requires_same_payload_and_is_not_automatic(self):
  self.m.runner=lambda *a:1/0
  with patch('monitor.rag.authorized',return_value=True):
   self.assertEqual(self.m.event(self.data,'token')['status'],'failed_review_required')
   self.assertEqual(self.m.event(self.data,'token')['status'],'duplicate')
   self.assertEqual(self.m.event({**self.data,'text':'changed','retry_reviewed':True},'token')['status'],'retry_denied')
   captured=[]
   def success(data,token):captured.append(data);return {'status':'pending_human_approval'}
   self.m.runner=success
   self.assertEqual(self.m.event({**self.data,'retry_reviewed':True},'token')['status'],'pending_human_approval')
   self.assertEqual(captured[0]['request_id'],self.data['event_id'])
   self.assertEqual(self.m.event({**self.data,'retry_reviewed':True},'token')['status'],'retry_denied')
 def test_invalid_event_does_not_reserve_identifier(self):
  with self.assertRaises(ValueError):self.m.event({**self.data,'text':''},'token')
  with self.m.connect() as c:self.assertEqual(c.execute('select count(*) from events').fetchone()[0],0)
 def test_retention_removes_expired_identifiers(self):
  with self.m.connect() as c:
   c.execute('insert into events(id,created,status) values(?,?,?)',('expired',0,'failed_review_required'))
   self.m.prune(c)
   self.assertEqual(c.execute('select count(*) from events').fetchone()[0],0)
