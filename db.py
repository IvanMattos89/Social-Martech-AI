import hardening
import os,json,re,urllib.request,urllib.parse

def call(path, token=None, method='GET', payload=None):
    url=os.environ.get('SUPABASE_URL','').rstrip('/')
    key=os.environ.get('SUPABASE_PUBLISHABLE_KEY','')
    if not re.fullmatch(r'https://[a-z0-9-]+\.supabase\.co',url) or not hardening.publishable(key): raise ValueError('Configure Supabase')
    headers={'apikey':key,'Content-Type':'application/json','Prefer':'return=representation'}
    if token: headers['Authorization']='Bearer '+token
    req=urllib.request.Request(url+path,headers=headers,method=method,data=None if payload is None else json.dumps(payload).encode())
    with hardening.open_request(req,timeout=20) as r:
        return hardening.read_json(r)

def uid(value):
    import uuid
    return str(uuid.UUID(value))

def analyze(data, token, runner, api=call):
    company=uid(data['company_id']); consent=uid(data['consent_id'])
    rows=api('/rest/v1/sm_consents?company_id=eq.'+company+'&id=eq.'+consent+'&revoked_at=is.null',token)
    if len(rows)!=1 or rows[0]['adult_confirmed'] is not True or rows[0]['consent'] is not True: return {'status':'blocked'}
    products=api('/rest/v1/sm_products?company_id=eq.'+company+'&stock=gt.0&limit=50',token)
    result=runner({'text':data['text'],'adult_confirmed':True,'consent':True,'catalog':[{'id':p['id'],'name':p['name'],'available':True} for p in products]})
    if result.get('status')=='pending_human_approval':
        rows=api('/rest/v1/sm_consents?company_id=eq.'+company+'&id=eq.'+consent+'&revoked_at=is.null',token)
        if len(rows)!=1 or rows[0].get('consent') is not True or rows[0].get('adult_confirmed') is not True:return {'status':'blocked'}
        api('/rest/v1/sm_recommendations',token,'POST',{'company_id':company,'consent_id':consent,'result':result})
    return result
