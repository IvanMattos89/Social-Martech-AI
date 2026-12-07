import hardening
import os,json,re,urllib.request,urllib.parse,urllib.error,uuid

def call(path, token=None, method='GET', payload=None):
    url=os.environ.get('SUPABASE_URL','').rstrip('/')
    key=os.environ.get('SUPABASE_PUBLISHABLE_KEY','')
    if not re.fullmatch(r'https://[a-z0-9-]+\.supabase\.co',url) or not hardening.publishable(key): raise ValueError('Configure Supabase')
    headers={'apikey':key,'Content-Type':'application/json','Prefer':'return=representation'}
    if token: headers['Authorization']='Bearer '+token
    req=urllib.request.Request(url+path,headers=headers,method=method,data=None if payload is None else json.dumps(payload).encode())
    try:
        with hardening.open_request(req,timeout=20) as r:
            return hardening.read_json(r)
    except urllib.error.HTTPError as error:
        with error:
            try: message=hardening.read_json(error,64000).get('message','')
            except Exception: message=''
        for reason in ('Catálogo alterado','Consentimento indisponível'):
            if reason in message:raise ValueError(reason) from None
        raise ValueError('Operação de banco indisponível') from None

def uid(value):
    import uuid
    return str(uuid.UUID(value))

def analyze(data, token, runner, api=call):
    company=uid(data['company_id']); consent=uid(data['consent_id'])
    rows=api('/rest/v1/sm_consents?company_id=eq.'+company+'&id=eq.'+consent+'&revoked_at=is.null',token)
    if len(rows)!=1 or rows[0]['adult_confirmed'] is not True or rows[0]['consent'] is not True: return {'status':'blocked'}
    products=api('/rest/v1/sm_products?company_id=eq.'+company+'&stock=gt.0&limit=50',token)
    result=runner({'text':data['text'],'adult_confirmed':True,'consent':True,'catalog':[{'id':p['id'],'name':p['name'],'available':True} for p in products]})
    if result.get('status')!='pending_human_approval': return result
    # Persistência atômica e idempotente pela mesma RPC do RAG: ela trava
    # consentimento e produtos, revalida o snapshot e grava lead+recomendação
    # numa só transação. A escrita direta em sm_recommendations está revogada
    # desde a migração de integridade, então o POST direto falharia.
    intent=data.get('intent','curiosidade')
    if intent not in ('compra','pesquisa','curiosidade'): raise ValueError('Intenção inválida')
    selected=result.get('recommendation',{}).get('product_ids',[])
    by_id={p['id']:p for p in products}
    if not selected or len(set(selected))!=len(selected) or any(i not in by_id for i in selected): raise ValueError('Seleção inválida')
    snapshot=[{'id':p['id'],'name':p['name'],'description':p.get('description',''),'price':str(p['price'])} for p in (by_id[i] for i in selected) if 'price' in p]
    if len(snapshot)!=len(selected): raise ValueError('Catálogo incompleto')
    secret=os.getenv('SM_WRITE_SECRET','')
    if len(secret)<32: raise ValueError('Configure SM_WRITE_SECRET no backend')
    result['intent_observed']=intent
    result['catalog_snapshot']=snapshot
    result['generation_model']=os.getenv('GEMINI_MODEL','gemini-3.5-flash-lite')
    request_id=uid(data['request_id']) if data.get('request_id') else str(uuid.uuid4())
    return api('/rest/v1/rpc/sm_record_recommendation',token,'POST',{'p_company':company,'p_consent':consent,'p_request':request_id,'p_result':result,'p_write_secret':secret})
