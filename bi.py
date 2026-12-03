"""Company-scoped reporting; no inferred revenue or fabricated attribution."""
import csv,io,datetime,decimal,json
from collections import Counter
import db
D=decimal.Decimal

def dates(start,end):
 a=datetime.date.fromisoformat(start); b=datetime.date.fromisoformat(end)
 if not 0 <= (b-a).days <= 365: raise ValueError('Período inválido')
 return a,b

def pages(api,token,table,query):
 rows=[]
 for offset in range(0,100000,500):
  part=api('/rest/v1/'+table+'?'+query+'&order=id.asc&limit=500&offset='+str(offset),token)
  rows.extend(part)
  if len(part)<500:return rows
 raise ValueError('Limite de relatório excedido')

def summarize(leads,recs,finance):
 stages=Counter(x['stage'] for x in leads); converted=stages['convertido']; n=len(leads)
 revenue=sum((D(str(x['revenue'])) for x in finance),D(0)); cost=sum((D(str(x['cost'])) for x in finance),D(0))
 return {'leads':n,'converted':converted,'conversion_rate':round(100*converted/n,2) if n else None,'recommendations':len(recs),'stages':dict(stages),'finance_entries':len(finance),'revenue':str(revenue) if finance else None,'cost':str(cost) if finance else None,'roi':float(round(100*(revenue-cost)/cost,2)) if cost>0 else None}

def report(data,token,api=db.call):
 c=db.uid(data['company_id']); a,b=dates(data['start'],data['end']); end=b+datetime.timedelta(days=1)
 if len(api('/rest/v1/sm_companies?id=eq.'+c,token))!=1:raise PermissionError('Empresa inacessível')
 q='company_id=eq.'+c
 period='&created_at=gte.'+str(a)+'T00:00:00Z&created_at=lt.'+str(end)+'T00:00:00Z'
 leads=pages(api,token,'sm_leads',q+period); recs=pages(api,token,'sm_recommendations',q+period)
 finance=pages(api,token,'sm_finance_daily',q+'&day=gte.'+str(a)+'&day=lt.'+str(end))
 transitions=pages(api,token,'sm_stage_history',q+period+'&new_stage=eq.convertido')
 metrics=summarize(leads,recs,finance)
 metrics['conversion_events']=len(transitions)
 metrics['leads_converted_in_period']=len({x['lead_id'] for x in transitions})
 return {'start':str(a),'end':str(b),'basis':'UTC; funil: leads criados no período e estágio atual; eventos de conversão: mudanças registradas após a migração 1.1, inclusive leads antigos; valores financeiros manuais','metrics':metrics}

def trends(monitor):
 # Latest two successful samples per platform; never sum repeated samples.
 out=[]
 with monitor.connect() as c:
  for p, in c.execute('select distinct platform from snapshots'):
   samples=[]
   for ts,raw in c.execute('select created,result from snapshots where platform=? order by id desc',(p,)):
    r=json.loads(raw)
    if r.get('status')=='ok':samples.append((ts,r))
    if len(samples)==2:break
   if samples:
    ts,r=samples[0]; prev=samples[1][1] if len(samples)>1 else None
    out.append({'platform':p,'timestamp':ts,'count':r['count'],'topics':r['topics'],'delta':r['count']-prev['count'] if prev else None})
 return out

def export_csv(result):
 f=io.StringIO(); w=csv.writer(f,delimiter=';');w.writerow(['indicador','valor']);
 for k,v in result['metrics'].items():w.writerow([k,json.dumps(v,ensure_ascii=False) if isinstance(v,dict) else v])
 return '\ufeff'+f.getvalue()
