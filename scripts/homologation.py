"""Live, read-only acceptance probes. No customer data or secret output."""
import os, json, urllib.request, urllib.error, re, sys, math
from pathlib import Path
results=[]
def probe(name, required, fn):
    if not all(os.getenv(k) for k in required):
        results.append({"test":name,"status":"NOT_CONFIGURED"})
        return
    try:
        fn()
        results.append({"test":name,"status":"PASS"})
    except Exception as e:
        results.append({"test":name,"status":"FAIL","error_type":type(e).__name__})
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs): return None
def request(url, headers=None, body=None, expected=(200,)):
    req=urllib.request.Request(url,headers={"Content-Type":"application/json",**(headers or {})},data=None if body is None else json.dumps(body).encode())
    try:
        with urllib.request.build_opener(NoRedirect()).open(req,timeout=30) as r:
            status=r.status; raw=r.read(2000001)
    except urllib.error.HTTPError as e:
        status=e.code; raw=b""
    if status not in expected or len(raw)>2000000: raise ValueError("Unexpected response")
    return json.loads(raw) if raw else None
def config():
    url=os.environ["HOMOLOG_SUPABASE_URL"]
    key=os.environ["HOMOLOG_SUPABASE_KEY"]
    if url!="https://tczkdeoxbfencefrhnpv.supabase.co" or not re.fullmatch(r"sb_publishable_[A-Za-z0-9_-]+",key): raise ValueError("Wrong environment")
    return url,{"apikey":key}
def anon():
    url,h=config()
    request(url+"/rest/v1/sm_products?select=id&limit=1",h,expected=(401,403))
def login():
    url,h=config()
    data=request(url+"/auth/v1/token?grant_type=password",h,{"email":os.environ["HOMOLOG_EMAIL"],"password":os.environ["HOMOLOG_PASSWORD"]})
    token=data["access_token"]
    try:
        request(url+"/auth/v1/user",{**h,"Authorization":"Bearer "+token})
        request(url+"/rest/v1/sm_companies?select=id&limit=1",{**h,"Authorization":"Bearer "+token})
        request(url+"/auth/v1/token?grant_type=password",h,{"email":os.environ["HOMOLOG_EMAIL"],"password":os.environ["HOMOLOG_PASSWORD"]+"-invalid"},expected=(400,401))
    finally:
        request(url+"/auth/v1/logout?scope=local",{**h,"Authorization":"Bearer "+token},{},expected=(200,204))
def embedding():
    data=request("https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-001:embedContent",{"x-goog-api-key":os.environ["HOMOLOG_GEMINI_KEY"]},{"model":"models/gemini-embedding-001","content":{"parts":[{"text":"Produto fictício: camisa de algodão"}]},"outputDimensionality":768})
    v=data["embedding"]["values"]
    if len(v)!=768 or not all(isinstance(x,(int,float)) and math.isfinite(x) for x in v) or not any(v): raise ValueError("Invalid vector")
def generation():
    data=request("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",{"x-goog-api-key":os.environ["HOMOLOG_GEMINI_KEY"]},{"contents":[{"parts":[{"text":"Responda apenas OK. Teste fictício de homologação."}]}]})
    if not any(p.get("text","").strip() for c in data.get("candidates",[]) for p in c.get("content",{}).get("parts",[])): raise ValueError("Empty generation")
def muse_generation():
    data=request("https://api.meta.ai/v1/chat/completions",{"Authorization":"Bearer "+os.environ["HOMOLOG_MUSE_KEY"]},{'model':'muse-spark-1.3','messages':[{'role':'user','content':'Responda apenas OK. Teste fictício de homologação.'}],'temperature':0})
    content=data['choices'][0]['message']['content']
    if not isinstance(content,str) or not content.strip(): raise ValueError("Empty generation")
def pages():
    url="https://ivanmattos89.github.io/Social-Martech-AI/"
    with urllib.request.build_opener(NoRedirect()).open(url,timeout=30) as response:
        raw=response.read(2000001)
        if response.status!=200 or len(raw)>2000000 or b"socialmatch" not in raw.lower():
            raise ValueError("Unexpected demo")
base=["HOMOLOG_SUPABASE_URL","HOMOLOG_SUPABASE_KEY"]
probe("public_demo",[],pages)
probe("supabase_anon",base,anon)
probe("supabase_login_and_logout",base+["HOMOLOG_EMAIL","HOMOLOG_PASSWORD"],login)
probe("gemini_embedding",["HOMOLOG_GEMINI_KEY"],embedding)
probe("gemini_generation",["HOMOLOG_GEMINI_KEY"],generation)
probe("muse_generation",["HOMOLOG_MUSE_KEY"],muse_generation)
for name in ["cross_tenant_real_jwt","rag_end_to_end","concurrent_revocation","n8n_live","social_apis","backup_restore","load","pentest","lgpd_review"]:
    results.append({"test":name,"status":"NOT_IMPLEMENTED"})
Path("homologation-results.json").write_text(json.dumps(results,indent=2),encoding="utf-8")
print(json.dumps(results,indent=2))
sys.exit(0 if all(r["status"]=="PASS" for r in results) else 1)
