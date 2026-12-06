"""Local durable scheduler and authenticated internal webhook. No raw events persisted."""
import os, json, sqlite3, time, hashlib, threading, logging, uuid
from pathlib import Path
from contextlib import contextmanager
import app, rag, db, hardening
LOG=logging.getLogger('socialmatch.monitor')
PLATFORMS=('Instagram','Facebook','YouTube','Threads','Bluesky')
class Monitor:
 def __init__(self,path,collector=app.check,runner=rag.analyze):
  self.path=path; self.collector=collector; self.runner=runner; self.lock=threading.Lock()
  self.retention_days=int(os.getenv('MONITOR_EVENT_RETENTION_DAYS','90'))
  if not 7<=self.retention_days<=3650:raise ValueError('Retenção de eventos deve estar entre 7 e 3650 dias')
  with self.connect() as c:
   c.execute('create table if not exists snapshots(id integer primary key, platform text, created real, result text)')
   c.execute('create table if not exists events(id text primary key, created real, status text)')
   if 'payload_hash' not in {row[1] for row in c.execute('pragma table_info(events)')}:
    c.execute('alter table events add column payload_hash text')
   self.prune(c)
 def prune(self,c):
  c.execute('delete from events where created<?',(time.time()-self.retention_days*86400,))
  c.execute('delete from snapshots where created<?',(time.time()-30*86400,))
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
     except Exception: r={'status':'erro','transient':True}
     # Só erro transitório (429/5xx/conexão) merece retry; erro permanente
     # (401/403/400) não muda na segunda tentativa e só gera ruído.
     if r.get('status')!='erro' or not r.get('transient') or attempt==2: break
     time.sleep(2**attempt)
    safe={'status':r.get('status','erro'),'count':r.get('count',0),'topics':r.get('topics',{})}
    with self.connect() as c:
     c.execute('insert into snapshots(platform,created,result) values(?,?,?)',(p,time.time(),json.dumps(safe)))
     self.prune(c)
    LOG.info('poll platform=%s status=%s',p,safe['status']); results[p]=safe
   return results
  finally: self.lock.release()
 def event(self,data,token):
  eid=str(uuid.UUID(data['event_id'])); company=db.uid(data['company_id']); consent=db.uid(data['consent_id'])
  text=data['text'];intent=data.get('intent','curiosidade')
  if not isinstance(text,str) or not 0<len(text)<=2000 or intent not in ('compra','pesquisa','curiosidade','auto'):raise ValueError('Evento inválido')
  # Authenticate and scope before reserving an event identifier.
  if not rag.authorized(db.call,token,company,consent): return {'status':'blocked'}
  key=hashlib.sha256((company+consent+eid).encode()).hexdigest()
  payload_hash=hashlib.sha256(json.dumps([text,intent],ensure_ascii=False).encode()).hexdigest()
  with self.connect() as c:
   self.prune(c)
   if data.get('retry_reviewed') is True:
    # Explicit operator review only. Legacy events without a payload hash cannot retry.
    changed=c.execute("update events set status='processing',created=? where id=? and payload_hash=? and (status='failed_review_required' or (status='processing' and created<?))",(time.time(),key,payload_hash,time.time()-900)).rowcount
    if not changed:return {'status':'retry_denied'}
   else:
    try: c.execute('insert into events(id,created,status,payload_hash) values(?,?,?,?)',(key,time.time(),'processing',payload_hash))
    except sqlite3.IntegrityError: return {'status':'duplicate'}
  try:
   result=self.runner({'company_id':company,'consent_id':consent,'text':text,'intent':intent,'request_id':eid},token)
   status=result.get('status','unknown')
  except ValueError:
   # Entrada/resposta inválida (ex.: Gemini malformado): não é falha de revisão.
   status='unavailable'; result={'status':status}
  except Exception:
   status='failed_review_required'; result={'status':status}
  with self.connect() as c: c.execute('update events set status=? where id=?',(status,key))
  LOG.info('event status=%s',status)
  return result
 def latest(self):
  with self.connect() as c: return {p:json.loads(r) for p,r in c.execute('select s.platform,s.result from snapshots s join (select platform,max(id) id from snapshots group by platform) x on s.id=x.id')}
def valid_secret(value):
 return hardening.valid_secret(value)
def schedule(m,stop,interval):
 while not stop.is_set():
  try: m.poll()
  except Exception: LOG.error('poll cycle failed')
  stop.wait(interval)
