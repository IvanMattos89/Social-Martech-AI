export const stages=['novo','qualificado','em_atendimento','convertido','perdido'];
export const labels=['Novos','Qualificados','Em atendimento','Convertidos','Perdidos'];
export function scope(company,id){if(!/^[\da-f-]{36}$/i.test(company)||id&&!/^[\da-f-]{36}$/i.test(id))throw Error('Identificador inválido');return '?company_id=eq.'+company+(id?'&id=eq.'+id:'');}
export function metrics(products,leads,history){return {products:products.length,leads:leads.length,history:history.length,converted:leads.filter(l=>l.stage==='convertido').length};}
export function connection(url,key){if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url)||!key||key.startsWith('sb_secret_'))throw Error('Informe URL e chave publishable');if(!key.startsWith('sb_publishable_'))throw Error('Use a chave publishable, não uma chave secreta');return url;}
export async function request(url,opts={}){const r=await fetch(url,opts);const t=await r.text();if(!r.ok)throw Error('Falha HTTP '+r.status);return t?JSON.parse(t):null;}
export function supabase(config,token,path,method='GET',body){return request(connection(config.url,config.key)+path,{method,headers:{apikey:config.key,...(token?{Authorization:'Bearer '+token}:{}),'Content-Type':'application/json',Prefer:'return=representation'},body:body===undefined?undefined:JSON.stringify(body)});}
export function backend(token,path,body){return request('/api/'+path,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body)});}
