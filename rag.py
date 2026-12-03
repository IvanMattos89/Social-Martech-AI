import os,json,math,urllib.request
import db,ai
MODEL='gemini-embedding-001'
def vector(values):
 if not isinstance(values,list) or len(values)!=768 or any(type(x) not in (float,int) or not math.isfinite(x) for x in values): raise ValueError('Vetor inválido')
 norm=math.sqrt(sum(x*x for x in values))
 if not norm: raise ValueError('Vetor vazio')
 return [x/norm for x in values]
def embed(text,query=False):
 key=os.getenv('GEMINI_API_KEY')
 if not key: raise ValueError('Configure Gemini')
 payload={'model':'models/'+MODEL,'content':{'parts':[{'text':text}]},'taskType':'RETRIEVAL_QUERY' if query else 'RETRIEVAL_DOCUMENT','outputDimensionality':768}
 req=urllib.request.Request('https://generativelanguage.googleapis.com/v1beta/models/'+MODEL+':embedContent',data=json.dumps(payload).encode(),headers={'x-goog-api-key':key,'Content-Type':'application/json'})
 with urllib.request.urlopen(req,timeout=30) as r: return vector(json.load(r)['embedding']['values'])
def index_product(data,token,api=db.call,embedding=embed):
 c=db.uid(data['company_id']); p=db.uid(data['product_id']); path='/rest/v1/sm_products?company_id=eq.'+c+'&id=eq.'+p
 rows=api(path,token)
 if len(rows)!=1: raise ValueError('Produto inacessível')
 row=rows[0]; v=embedding(row['name']+' '+row['description'])
 import urllib.parse
 path+='&name=eq.'+urllib.parse.quote(row['name'],safe='')+'&description=eq.'+urllib.parse.quote(row['description'],safe='')
 updated=api(path,token,'PATCH',{'embedding':vector(v),'embedding_model':MODEL})
 if len(updated)!=1: raise ValueError('Produto alterado durante indexação')
 return {'status':'indexed','product_id':p}
def score(intent):
 return {'compra':90,'pesquisa':65,'curiosidade':25}.get(intent,0)
def authorized(api,token,c,s):
 rows=api('/rest/v1/sm_consents?company_id=eq.'+c+'&id=eq.'+s+'&revoked_at=is.null',token)
 return len(rows)==1 and rows[0].get('adult_confirmed') is True and rows[0].get('consent') is True
def analyze(data,token,api=db.call,embedding=embed,runner=ai.run):
 c=db.uid(data['company_id']); s=db.uid(data['consent_id'])
 if not authorized(api,token,c,s):return {'status':'blocked'}
 text=data['text']; intent=data.get('intent','curiosidade')
 if not isinstance(text,str) or not 0<len(text)<=2000 or intent not in ('compra','pesquisa','curiosidade'):raise ValueError('Entrada inválida')
 rows=api('/rest/v1/rpc/sm_search_products',token,'POST',{'p_company':c,'p_embedding':vector(embedding(text,True)),'p_model':MODEL,'p_limit':8})
 if not rows:return {'status':'no_match'}
 result=runner({'text':text,'adult_confirmed':True,'consent':True,'catalog':[{'id':p['id'],'name':p['name'],'available':True} for p in rows if p['stock']>0]})
 if result.get('status')!='pending_human_approval':return result
 if not authorized(api,token,c,s):return {'status':'blocked'}
 result['lead_score']=score(intent); result['retrieved_products']=[{'id':p['id'],'name':p['name'],'similarity':p['similarity']} for p in rows]
 path='/rest/v1/sm_leads?company_id=eq.'+c+'&consent_id=eq.'+s
 if api(path,token):api(path,token,'PATCH',{'score':score(intent)})
 else:api('/rest/v1/sm_leads',token,'POST',{'company_id':c,'consent_id':s,'score':score(intent)})
 api('/rest/v1/sm_recommendations',token,'POST',{'company_id':c,'consent_id':s,'result':result})
 return result
