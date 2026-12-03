"""Bounded public-source monitoring. No author profiles, lead creation or disk storage."""
import copy
import datetime as dt
import email.utils
import json
import re
import threading
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from collections import OrderedDict
from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser
import hardening

UTC = dt.timezone.utc
TTL = 300
_cache = OrderedDict()
_requests = OrderedDict()
_lock = threading.Lock()
_slots = threading.BoundedSemaphore(2)


class BusyError(Exception):
    pass


class PlainText(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.parts = []
        self.hidden = 0

    def handle_starttag(self, tag, attrs):
        if tag in ('script', 'style'): self.hidden += 1
        if tag in ('p', 'br', 'div'): self.parts.append(' ')

    def handle_endtag(self, tag):
        if tag in ('script', 'style'): self.hidden = max(0, self.hidden - 1)
        if tag in ('p', 'div'): self.parts.append(' ')

    def handle_data(self, value):
        if not self.hidden: self.parts.append(value)


def plain(value, limit=240):
    parser = PlainText()
    parser.feed(str(value or '')[:30000])
    text = re.sub(r'\s+', ' ', ''.join(parser.parts)).strip()
    # Short excerpts only; original text stays at the source.
    return ' '.join(text.split()[:24])[:limit]


def url(value):
    try:
        parsed = urllib.parse.urlsplit(value)
        if parsed.scheme == 'https' and parsed.hostname and not parsed.username and not parsed.password:
            return value[:2000]
    except (ValueError, TypeError): pass
    return None


def date(value):
    try:
        result = dt.datetime.fromisoformat(value.replace('Z', '+00:00'))
    except (ValueError, AttributeError):
        try: result = email.utils.parsedate_to_datetime(value)
        except (ValueError, TypeError, AttributeError): return None
    if result.tzinfo is None: result = result.replace(tzinfo=UTC)
    return result.astimezone(UTC)


def parameters(query, days, tags):
    if not isinstance(query, str): raise ValueError('Informe um tema de pesquisa.')
    query = re.sub(r'\s+', ' ', query).strip()
    if not 2 <= len(query) <= 120 or re.search(r'[\x00-\x1f]', query):
        raise ValueError('O tema deve ter de 2 a 120 caracteres.')
    if str(days) not in ('7', '30', '90'): raise ValueError('Escolha 7, 30 ou 90 dias.')
    if not isinstance(tags, str): raise ValueError('Hashtags inválidas.')
    parts = [t.strip().lstrip('#').lower() for t in tags.split(',') if t.strip()]
    if not parts:
        normalized = unicodedata.normalize('NFKD', query).encode('ascii', 'ignore').decode().lower()
        parts = ['modamasculina', 'menswear'] if 'masculin' in normalized else [re.sub(r'[^a-z0-9]', '', normalized)[:40]]
    if len(parts) > 3 or any(not re.fullmatch(r'[\w]{2,40}', t) for t in parts):
        raise ValueError('Informe até 3 hashtags, com 2 a 40 letras ou números, separadas por vírgula.')
    return query, int(days), list(dict.fromkeys(parts))


def fetch(address):
    req = urllib.request.Request(address, headers={'User-Agent': 'SocialMatchAI/1.1 public-research', 'Accept': 'application/json, application/rss+xml'})
    with hardening.open_request(req, timeout=10) as response:
        raw = response.read(2_000_001)
        if len(raw) > 2_000_000: raise ValueError('Resposta excede limite.')
        return raw


def recent(value, now, days):
    return value is not None and now - dt.timedelta(days=days) <= value <= now + dt.timedelta(minutes=5)


def mastodon(tag, days, now, loader=fetch):
    address = 'https://mastodon.social/api/v1/timelines/tag/' + urllib.parse.quote(tag, safe='') + '?limit=40'
    rows = json.loads(loader(address))
    if not isinstance(rows, list): raise ValueError('Resposta inválida.')
    items = []
    for row in rows[:40]:
        if not isinstance(row, dict) or row.get('sensitive') or row.get('visibility') != 'public' or row.get('reblog'): continue
        published = date(row.get('created_at'))
        link = url(row.get('url'))
        if not recent(published, now, days) or not link: continue
        excerpt = plain(row.get('content'))
        if not excerpt: continue
        count = lambda key: row[key] if type(row.get(key)) is int and row[key] >= 0 else None
        items.append({'type': 'social', 'source': 'Mastodon', 'title': 'Publicação com #' + tag, 'excerpt': excerpt,
                      'url': link, 'published_at': published.isoformat(), 'matched_by': '#' + tag,
                      'likes': count('favourites_count'), 'shares': count('reblogs_count'), 'replies': count('replies_count')})
    return items, {'name': 'Mastodon #' + tag, 'kind': 'social', 'status': 'ok', 'received': len(rows),
                   'returned': len(items), 'url': address, 'detail': 'Amostra de até 40 publicações federadas por hashtag; não é busca global nem total de menções.'}


def news(query, days, now, loader=fetch):
    address = 'https://news.google.com/rss/search?' + urllib.parse.urlencode({'q': query + ' when:' + str(days) + 'd', 'hl': 'pt-BR', 'gl': 'BR', 'ceid': 'BR:pt-419'})
    raw = loader(address)
    if b'<!DOCTYPE' in raw.upper() or b'<!ENTITY' in raw.upper(): raise ValueError('XML não permitido.')
    rows = ET.fromstring(raw).findall('./channel/item')[:100]
    items = []
    for row in rows:
        published = date(row.findtext('pubDate'))
        link = url(row.findtext('link'))
        title = plain(row.findtext('title'), 240)
        if not link or not title or not recent(published, now, days): continue
        items.append({'type': 'news', 'source': plain(row.findtext('source') or 'Google Notícias', 100),
                      'title': title, 'excerpt': '', 'url': link, 'published_at': published.isoformat(),
                      'matched_by': query, 'likes': None, 'shares': None, 'replies': None})
        if len(items) == 30: break
    return items, {'name': 'Google Notícias RSS', 'kind': 'news', 'status': 'ok', 'received': len(rows),
                   'returned': len(items), 'url': address, 'detail': 'Até 30 títulos publicados no período. Notícias são separadas de publicações sociais.'}


def collect(query, days=30, tags='', loader=fetch, now=None):
    query, days, tags = parameters(query, days, tags)
    now = now or dt.datetime.now(UTC)
    jobs = [('Google Notícias RSS', lambda: news(query, days, now, loader))]
    jobs += [('Mastodon #' + tag, lambda tag=tag: mastodon(tag, days, now, loader)) for tag in tags]
    sources, items = [], []
    with ThreadPoolExecutor(max_workers=4) as pool:
        futures = [(name, pool.submit(fn)) for name, fn in jobs]
        for name, future in futures:
            try:
                rows, status = future.result()
                items.extend(rows)
                sources.append(status)
            except Exception as error:
                code = error.code if isinstance(error, urllib.error.HTTPError) else None
                if isinstance(error, urllib.error.HTTPError): error.close()
                sources.append({'name': name, 'status': 'error', 'returned': 0, 'http_status': code,
                                'detail': 'Fonte indisponível' + (' (HTTP ' + str(code) + ')' if code else ' ou resposta inválida') + '. As outras fontes continuam disponíveis.'})
    # Same federated post can be returned by multiple tags; count each link once.
    unique = {item['url']: item for item in items}
    items = sorted(unique.values(), key=lambda item: item['published_at'], reverse=True)
    good = sum(source['status'] == 'ok' for source in sources)
    return {'status': 'ok' if good == len(sources) else 'partial' if good else 'unavailable', 'query': query,
            'period_days': days, 'tags': tags, 'collected_at': now.isoformat(), 'cached': False,
            'sources': sources, 'items': items,
            'summary': {'total': len(items), 'social': sum(i['type'] == 'social' for i in items), 'news': sum(i['type'] == 'news' for i in items)},
            'limitations': 'Amostras públicas consultadas sob demanda; não são audiência, demanda total, leads, intenção de compra nem métricas do Instagram. Datas de publicação vêm das fontes. Sem cadastro de perfis, contato ou envio de mensagens.'}


def search(query, days=30, tags='', client='local'):
    query, days, tags = parameters(query, days, tags)
    key = (query.casefold(), days, tuple(tags))
    stamp = time.monotonic()
    with _lock:
        recent_requests = [t for t in _requests.get(client, []) if stamp-t < 60]
        if len(recent_requests) >= 15: raise BusyError('Aguarde um minuto antes de pesquisar novamente.')
        _requests[client] = recent_requests + [stamp]
        _requests.move_to_end(client)
        while len(_requests) > 128: _requests.popitem(last=False)
        for old in list(_cache):
            if stamp - _cache[old][0] >= TTL: del _cache[old]
        if key in _cache:
            result = copy.deepcopy(_cache[key][1])
            result['cached'] = True
            return result
    if not _slots.acquire(False): raise BusyError('Duas buscas estão em andamento. Tente novamente em alguns segundos.')
    try:
        result = collect(query, days, ','.join(tags))
        with _lock:
            if result['status'] != 'unavailable':
                _cache[key] = (time.monotonic(), copy.deepcopy(result))
                while len(_cache) > 32: _cache.popitem(last=False)
        return result
    finally: _slots.release()
