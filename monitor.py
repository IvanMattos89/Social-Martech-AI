"""Local durable scheduler and authenticated internal webhook. No raw events persisted."""
import os, json, sqlite3, time, hmac, hashlib, threading, logging, uuid
from pathlib import Path
from contextlib import contextmanager
import app, rag, db
LOG=logging.getLogger('socialmatch.monitor')
PLATFORMS=('Instagram','Facebook','YouTube','Threads','Bluesky')
class Monitor:
 def __init__(self,path,collector=app.check,runner=rag.analyze):
  self.path=path; self.collector=collector; self.runner=runner; self.lock=threading.Lock()
  with self.connect() as c:
   c.execute('create table if not exists snapshots(id integer primary key, platform text, created real, result text)')
   c.execute('create table if not exists events(id text primary key, created real, status text)')
 @contextmanager
 def connect(self):
  connection=sqlite3.connect(self.path,timeout=15)
  try:
   with connection:
    yield connection
  finally:
   connection.close()
 def poll(self):
  if not self.lock.acquire(False): return {'status':'busy'}
  try:
   results={}
   for p in PLATFORMS:
    for attempt in range(3):
     try: r=self.collector(p,True)
     except Exception: r={'status':'erro'}
     if r.get('status')!='erro' or attempt==2: break
     time.sleep(2**attempt)
    safe={'status':r.get('status','erro'),'count':r.get('count',0),'topics':r.get('topics',{})}
    with self.connect() as c:
     c.execute('insert into snapshots(platform,created,result) values(?,?,?)',(p,time.time(),json.dumps(safe)))
     c.execute('delete from snapshots where created<?',(time.time()-30*86400,))
    LOG.info('poll platform=%s status=%s',p,safe['status']); results[p]=safe
   return results
  finally: self.lock.release()
 def event(self,data,token):
  eid=str(uuid.UUID(data['event_id'])); company=db.uid(data['company_id']); consent=db.uid(data['consent_id'])
  # Authenticate and scope before reserving an event identifier.
  if not rag.authorized(db.call,token,company,consent): return {'status':'blocked'}
  key=hashlib.sha256((company+consent+eid).encode()).hexdigest()
  with self.connect() as c:
   try: c.execute('insert into events values(?,?,?)',(key,time.time(),'processing'))
   except sqlite3.IntegrityError: return {'status':'duplicate'}
  try:
   result=self.runner({'company_id':company,'consent_id':consent,'text':data['text'],'intent':data.get('intent','curiosidade')},token)
   status=result.get('status','unknown')
  except Exception:
   status='failed_review_required'; result={'status':status}
  with self.connect() as c: c.execute('update events set status=? where id=?',(status,key))
  LOG.info('event status=%s',status)
  return result
 def latest(self):
  with self.connect() as c: return {p:json.loads(r) for p,r in c.execute('select s.platform,s.result from snapshots s join (select platform,max(id) id from snapshots group by platform) x on s.id=x.id')}
def valid_secret(value):
 secret=os.getenv('MONITOR_WEBHOOK_SECRET',''); return len(secret)>=32 and hmac.compare_digest(secret.encode('utf-8'),(value or '').encode('utf-8'))
def schedule(m,stop,interval):
 while not stop.is_set():
  try: m.poll()
  except Exception: LOG.error('poll cycle failed')
  stop.wait(interval)
