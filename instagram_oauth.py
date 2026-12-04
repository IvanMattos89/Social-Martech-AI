"""Operator-only, single-installation Meta OAuth. Tokens remain in server memory."""
import hashlib
import hmac
import os
import re
import secrets
import threading
import time
import urllib.parse
import urllib.request
import urllib.error
import hardening

CALLBACK = '/api/instagram/callback'
_pending = {}
_lock = threading.Lock()
_connection = None
_hashtag_cache = {}

def configuration():
    app_id = os.getenv('META_APP_ID', '')
    config_id = os.getenv('META_CONFIG_ID', '')
    redirect = os.getenv('META_REDIRECT_URI', '')
    parsed = urllib.parse.urlsplit(redirect)
    if not (app_id.isdigit() and config_id.isdigit() and os.getenv('META_APP_SECRET')
            and parsed.scheme == 'https' and parsed.hostname and not parsed.username
            and not parsed.password and parsed.path == CALLBACK and not parsed.query and not parsed.fragment):
        raise ValueError('Configure META_APP_ID, META_CONFIG_ID, META_APP_SECRET e META_REDIRECT_URI HTTPS no servidor.')
    return app_id, config_id, redirect

def begin():
    app_id, config_id, redirect = configuration()
    state, browser = secrets.token_urlsafe(32), secrets.token_urlsafe(32)
    with _lock:
        now = time.monotonic()
        for key in list(_pending):
            if _pending[key][1] < now:
                del _pending[key]
        if len(_pending) >= 20:
            raise ValueError('Muitas tentativas pendentes. Aguarde dez minutos.')
        _pending[state] = (hashlib.sha256(browser.encode()).digest(), now + 600)
    query = urllib.parse.urlencode(dict(client_id=app_id, config_id=config_id,
        redirect_uri=redirect, response_type='code', override_default_response_type='true', prompt='login', state=state))
    # Bind state to this browser at the HTTPS callback origin before visiting Meta.
    return redirect + '?' + urllib.parse.urlencode(dict(prepare=state, browser=browser)), browser, 'https://www.facebook.com/dialog/oauth?' + query

def consume(state, browser, remove=True):
    with _lock:
        saved = _pending.get(state)
        if not saved or saved[1] < time.monotonic() or not hmac.compare_digest(saved[0], hashlib.sha256(browser.encode()).digest()):
            raise ValueError('Login expirado ou não iniciado neste navegador. Inicie novamente pelo SocialMatch.')
        if remove:
            del _pending[state]

def graph(path, token, params=None):
    version = os.getenv('META_VERSION', 'v27.0')
    if not re.fullmatch(r'v\d+\.\d+', version):
        raise ValueError('Versão da API Meta inválida.')
    query = urllib.parse.urlencode(params or {})
    url = 'https://graph.facebook.com/' + version + '/' + path + ('?' + query if query else '')
    headers = {'Accept': 'application/json'}
    if token:
        headers['Authorization'] = 'Bearer ' + token
    with hardening.open_request(urllib.request.Request(url, headers=headers), timeout=15) as response:
        return hardening.read_json(response)

def complete(code):
    global _connection
    app_id, config_id, redirect = configuration()
    data = graph('oauth/access_token', None, dict(client_id=app_id,
        client_secret=os.environ['META_APP_SECRET'], code=code, redirect_uri=redirect))
    token = data.get('access_token')
    if not isinstance(token, str) or not token:
        raise ValueError('A Meta não retornou um token válido.')
    business = graph('me', token, {'fields': 'client_business_id'}).get('client_business_id')
    accounts = graph('me/assigned_instagram_accounts', token, {'fields': 'id,username', 'limit': 100}).get('data', [])
    expected = os.getenv('INSTAGRAM_USERNAME', 'ivanpmattos').lower()
    matches = [a for a in accounts if a.get('username', '').lower() == expected and str(a.get('id', '')).isdigit()]
    if len(matches) != 1 or not business:
        raise ValueError('Compartilhe a conta Instagram esperada e seu portfólio no login da Meta.')
    account = matches[0]
    with _lock:
        _connection = dict(token=token, business_id=business, account_id=str(account['id']), username=account['username'], config_id=config_id)

def status():
    try:
        configuration()
        ready, detail = True, 'Pronto para autorizar pela Meta.'
    except ValueError as error:
        ready, detail = False, str(error)
    with _lock:
        return dict(ready=ready, connected=bool(_connection), username=_connection['username'] if _connection else None,
                    detail=detail, storage='Token somente na memória; reiniciar exige reconectar.')

def media():
    with _lock:
        connection = dict(_connection) if _connection else None
    if not connection:
        raise ValueError('Conecte o Instagram primeiro.')
    data = graph(connection['account_id'] + '/media', connection['token'],
                 {'fields': 'id,caption,permalink,timestamp,like_count,comments_count', 'limit': 25})
    return {'username': connection['username'], 'data': data.get('data', []), 'source': 'Instagram Graph API', 'sample_limit': 25}

def overview():
    """Independent API checks: unavailable information is never represented as zero."""
    with _lock:
        connection = dict(_connection) if _connection else None
    if not connection:
        raise ValueError('Conecte o Instagram primeiro.')
    token, account = connection['token'], connection['account_id']
    def probe(path, params):
        try:
            return {'status': 'ok', 'data': graph(path, token, params)}
        except urllib.error.HTTPError as error:
            try:
                problem = hardening.read_json(error).get('error', {})
                code = problem.get('code')
            except Exception:
                code = None
            return {'status': 'indisponivel', 'http_status': error.code, 'meta_code': code,
                    'detail': 'A Meta não liberou esta consulta. Confira permissões e ativos compartilhados.'}
        except Exception:
            return {'status': 'indisponivel', 'detail': 'Falha de conexão ou resposta inválida.'}
    return {'username': connection['username'], 'source': 'Meta Graph API', 'checked_at': time.time(),
            'instagram_profile': probe(account, {'fields': 'id,username,name,biography,followers_count,follows_count,media_count,website'}),
            'instagram_media': probe(account+'/media', {'fields': 'id,caption,permalink,timestamp,like_count,comments_count', 'limit': 25}),
            'facebook_pages': probe('me/assigned_pages', {'fields': 'id,name,category', 'limit': 25})}

def hashtags(value):
    """A bounded top-media sample, never an invented search-volume ranking."""
    if not isinstance(value,str):
        raise ValueError('Informe uma hashtag.')
    tag=value.strip().lstrip('#').lower()
    if not re.fullmatch(r'[^\W_][\w]{1,49}',tag,re.UNICODE):
        raise ValueError('Use uma hashtag com 2 a 50 letras ou números, sem espaços.')
    with _lock:
        connection=dict(_connection) if _connection else None
        cached=_hashtag_cache.get((connection['account_id'],tag)) if connection else None
        if cached and cached[0]>time.monotonic():
            return {**cached[1],'cached':True}
    if not connection:
        raise ValueError('Conecte o Instagram primeiro.')
    try:
        found=graph('ig_hashtag_search',connection['token'],{'user_id':connection['account_id'],'q':tag}).get('data',[])
        if not found:
            return {'status':'vazio','hashtag':tag,'data':[],'detail':'A API não retornou essa hashtag. Isso não mede procura por produtos.'}
        hashtag_id=str(found[0].get('id',''))
        if not hashtag_id.isdigit():raise ValueError('Resposta de hashtag inválida.')
        data=graph(hashtag_id+'/top_media',connection['token'],{'user_id':connection['account_id'],
            'fields':'id,caption,permalink,timestamp,like_count,comments_count,media_type','limit':25}).get('data',[])
    except urllib.error.HTTPError as error:
        try:code=hardening.read_json(error).get('error',{}).get('code')
        except Exception:code=None
        return {'status':'bloqueado','hashtag':tag,'http_status':error.code,'meta_code':code,
            'data':[],'detail':'A Meta recusou a pesquisa pública por hashtag. Este recurso exige Instagram Public Content Access e um fluxo/token compatível. A conexão da sua conta não garante esse acesso.'}
    result=[]
    for item in data[:25]:
        url=item.get('permalink','')
        if not re.match(r'^https://(www\.)?instagram\.com/',url):continue
        count=lambda key:item.get(key) if isinstance(item.get(key),int) and not isinstance(item.get(key),bool) and item[key]>=0 else None
        likes,comments=count('like_count'),count('comments_count')
        result.append({'id':item.get('id'),'excerpt':' '.join(str(item.get('caption','')).split()[:24]),
            'url':url,'timestamp':item.get('timestamp'),'likes':likes,'comments':comments,
            'interactions':likes+comments if likes is not None and comments is not None else None})
    result.sort(key=lambda x:x['interactions'] if x['interactions'] is not None else -1,reverse=True)
    response={'status':'ok','hashtag':tag,'data':result,'sample_count':len(result),'sample_limit':25,
        'checked_at':time.time(),'source':'Instagram Graph API — top_media','cached':False,
        'detail':'Amostra ordenada por curtidas + comentários disponíveis; não é volume de buscas, vendas nem ranking global de produtos. A Meta limita hashtags únicas por conta.'}
    with _lock:
        if len(_hashtag_cache)>=30:_hashtag_cache.clear()
        _hashtag_cache[(connection['account_id'],tag)]=(time.monotonic()+300,response)
    return response
