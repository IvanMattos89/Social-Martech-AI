import datetime as dt
import io
import json
import unittest
import urllib.error
import urllib.request
import threading
from http.server import ThreadingHTTPServer
from unittest.mock import patch
import social_public as sp
import server_v09

NOW=dt.datetime(2026,12,3,12,tzinfo=sp.UTC)
POST={'visibility':'public','sensitive':False,'created_at':'2026-12-02T10:00:00Z',
      'url':'https://mastodon.social/@fixture/1','content':'<p>Moda masculina <b>casual</b> &amp; camisa</p>',
      'favourites_count':3,'reblogs_count':1,'replies_count':0,'account':{'email':'not-returned','username':'not-returned'}}
RSS=b'''<rss><channel><item><title>Moda masculina e algodao</title><link>https://news.google.com/articles/fixture</link><pubDate>Wed, 02 Dec 2026 10:00:00 GMT</pubDate><source>Jornal de teste</source></item></channel></rss>'''

def loader(address):
    return RSS if address.startswith('https://news.google.com/') else json.dumps([POST]).encode()


class PublicSources(unittest.TestCase):
    def test_validation_rejects_unbounded_query_period_and_tags(self):
        for args in [('x',30,''),('x'*121,30,''),('moda',365,''),('moda',30,'http://evil.example'),('moda',30,'aa,bb,cc,dd')]:
            with self.assertRaises(ValueError):sp.parameters(*args)
        self.assertEqual(sp.parameters(' moda masculina ',30,''),('moda masculina',30,['modamasculina','menswear']))

    def test_duplicates_are_counted_once_and_author_fields_never_return(self):
        result=sp.collect('moda masculina',30,'modamasculina,menswear',loader,NOW)
        self.assertEqual(result['summary'],{'total':2,'social':1,'news':1})
        self.assertNotIn('not-returned',json.dumps(result))
        post=next(i for i in result['items'] if i['type']=='social')
        self.assertEqual(post['likes'],3)
        self.assertNotIn('<',post['excerpt'])
        news=next(i for i in result['items'] if i['type']=='news')
        self.assertIsNone(news['likes'])

    def test_sensitive_private_boost_old_and_invalid_urls_are_filtered(self):
        rows=[POST,{**POST,'sensitive':True},{**POST,'visibility':'private'},
              {**POST,'reblog':POST},{**POST,'created_at':'2020-01-01T00:00:00Z'},
              {**POST,'created_at':'not-a-date'},{**POST,'url':'javascript:alert(1)'},{**POST,'url':'http://unsafe.example'}]
        items,_=sp.mastodon('menswear',30,NOW,lambda _:json.dumps(rows).encode())
        self.assertEqual(len(items),1)

    def test_excerpt_is_short_and_script_text_removed(self):
        text=sp.plain('<p>Hello</p><script>secret()</script><style>bad</style>'+(' word'*100))
        self.assertNotIn('secret',text)
        self.assertNotIn('bad',text)
        self.assertLessEqual(len(text.split()),24)

    def test_source_failure_keeps_actual_results_from_other_sources(self):
        def partial(address):
            if 'mastodon.social' in address:raise urllib.error.HTTPError(address,429,'limit',{},io.BytesIO(b''))
            return RSS
        result=sp.collect('moda masculina',30,'menswear',partial,NOW)
        self.assertEqual(result['status'],'partial')
        self.assertEqual(result['summary']['news'],1)
        self.assertEqual(result['summary']['social'],0)
        self.assertEqual(result['sources'][1]['http_status'],429)

    def test_total_failure_never_generates_items(self):
        def fail(_):raise TimeoutError()
        result=sp.collect('moda',30,'moda',fail,NOW)
        self.assertEqual(result['status'],'unavailable')
        self.assertEqual(result['items'],[])

    def test_xml_entities_rejected_and_empty_feed_is_valid(self):
        with self.assertRaises(ValueError):sp.news('moda',30,NOW,lambda _:b'<!DOCTYPE x><rss/>')
        self.assertEqual(sp.news('moda',30,NOW,lambda _:b'<rss><channel/></rss>')[0],[])

    def test_cache_is_bounded_response_is_copied_and_rate_limited(self):
        with patch.dict(sp._cache,{},clear=True),patch.dict(sp._requests,{},clear=True),patch('social_public.collect',return_value=sp.collect('moda',30,'moda',loader,NOW)) as collected:
            first=sp.search('moda',30,'moda','fixture')
            first['items'].clear()
            second=sp.search('moda',30,'moda','fixture')
            self.assertTrue(second['cached'])
            self.assertTrue(second['items'])
            self.assertEqual(collected.call_count,1)
            for _ in range(13):sp.search('moda',30,'moda','fixture')
            with self.assertRaises(sp.BusyError):sp.search('moda',30,'moda','fixture')

    def test_http_search_input_limits_and_unavailable_status(self):
        server=ThreadingHTTPServer(('127.0.0.1',0),server_v09.Handler)
        thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
        base='http://127.0.0.1:'+str(server.server_port)
        try:
            with patch('social_public.search',return_value={'status':'ok','items':[],'sources':[]}) as search:
                with urllib.request.urlopen(base+'/api/social/search?q=moda&days=7&tags=menswear') as response:
                    self.assertEqual(json.load(response)['status'],'ok')
                self.assertEqual(search.call_args.args[:3],('moda','7','menswear'))
            with self.assertRaises(urllib.error.HTTPError) as error:urllib.request.urlopen(base+'/api/social/search?q=aa&q=bb')
            self.assertEqual(error.exception.code,400);error.exception.close()
            with patch('social_public.search',side_effect=sp.BusyError('Aguarde')):
                with self.assertRaises(urllib.error.HTTPError) as error:urllib.request.urlopen(base+'/api/social/search?q=moda')
                self.assertEqual(error.exception.code,429);error.exception.close()
        finally:server.shutdown();server.server_close();thread.join()
