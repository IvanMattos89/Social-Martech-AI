import os
import unittest
import io
import urllib.error
from unittest.mock import patch
from urllib.parse import urlsplit, parse_qs
import instagram_oauth as oauth

class InstagramOAuthTests(unittest.TestCase):
    def setUp(self):
        self.env = patch.dict(os.environ, {'META_APP_ID':'123','META_CONFIG_ID':'456',
            'META_APP_SECRET':'test-only','META_REDIRECT_URI':'https://example.com/api/instagram/callback'})
        self.env.start()
        oauth._pending.clear()
        oauth._hashtag_cache.clear()
        oauth._connection = None
    def tearDown(self):
        self.env.stop()
        oauth._connection = None
        oauth._pending.clear()
    def test_state_browser_binding_and_single_use(self):
        url, browser, _ = oauth.begin()
        state = parse_qs(urlsplit(url).query)['prepare'][0]
        with self.assertRaises(ValueError): oauth.consume(state, 'other-browser')
        oauth.consume(state, browser)
        with self.assertRaises(ValueError): oauth.consume(state, browser)
    def test_state_expires(self):
        url,browser,_ = oauth.begin()
        state = parse_qs(urlsplit(url).query)['prepare'][0]
        with patch('instagram_oauth.time.monotonic', return_value=oauth._pending[state][1]+1):
            with self.assertRaises(ValueError): oauth.consume(state,browser)
    def test_no_http_or_wrong_callback(self):
        for value in ('http://example.com/api/instagram/callback','https://example.com/elsewhere','https://example.com/api/instagram/callback?x=1'):
            with patch.dict(os.environ, {'META_REDIRECT_URI':value}):
                with self.assertRaises(ValueError): oauth.begin()
    def test_expected_account_and_no_token_disclosure(self):
        with patch('instagram_oauth.graph', side_effect=[{'access_token':'private-test-token'}, {'client_business_id':'789'}, {'data':[{'id':'12','username':'ivanpmattos'}]}]):
            oauth.complete('code')
        self.assertTrue(oauth.status()['connected'])
        self.assertNotIn('private-test-token', str(oauth.status()))
    def test_wrong_account_rejected(self):
        with patch('instagram_oauth.graph', side_effect=[{'access_token':'private'}, {'client_business_id':'789'}, {'data':[{'id':'12','username':'someone_else'}]}]):
            with self.assertRaises(ValueError): oauth.complete('code')
        self.assertFalse(oauth.status()['connected'])

    def test_overview_preserves_real_counts_and_empty_results(self):
        oauth._connection = {'token':'private','account_id':'12','username':'ivanpmattos'}
        with patch('instagram_oauth.graph', side_effect=[{'followers_count':53,'media_count':0},{'data':[]},{'data':[]}]):
            data=oauth.overview()
        self.assertEqual(data['instagram_profile']['data']['followers_count'],53)
        self.assertEqual(data['instagram_media']['data']['data'],[])
        self.assertNotIn('private',str(data))

    def test_facebook_failure_does_not_erase_instagram_or_invent_zero(self):
        oauth._connection = {'token':'private','account_id':'12','username':'ivanpmattos'}
        error=urllib.error.HTTPError('https://graph.facebook.com',403,'Forbidden',{},io.BytesIO(b'{"error":{"code":200,"message":"private provider detail"}}'))
        with patch('instagram_oauth.graph', side_effect=[{'followers_count':53},{'data':[]},error]):
            data=oauth.overview()
        self.assertEqual(data['instagram_profile']['status'],'ok')
        self.assertEqual(data['facebook_pages']['status'],'indisponivel')
        self.assertEqual(data['facebook_pages']['meta_code'],200)
        self.assertNotIn('data',data['facebook_pages'])
        self.assertNotIn('private provider detail',str(data))

    def test_hashtag_refusal_is_not_a_fake_empty_success(self):
        oauth._connection={'token':'private','account_id':'12','username':'ivanpmattos'}
        error=urllib.error.HTTPError('https://graph.facebook.com',400,'Bad request',{},io.BytesIO(b'{"error":{"code":10}}'))
        with patch('instagram_oauth.graph',side_effect=error):
            result=oauth.hashtags('#modamasculina')
        self.assertEqual(result['status'],'bloqueado')
        self.assertEqual(result['meta_code'],10)

    def test_hashtag_sample_uses_real_metrics_and_caches(self):
        oauth._connection={'token':'private','account_id':'12','username':'ivanpmattos'}
        with patch('instagram_oauth.graph',side_effect=[{'data':[{'id':'345'}]}, {'data':[
            {'id':'1','caption':'Camisa masculina','permalink':'https://www.instagram.com/p/test/','like_count':12,'comments_count':3},
            {'id':'2','permalink':'https://evil.test/','like_count':999},
            {'id':'3','permalink':'https://www.instagram.com/p/other/'}]}]) as api:
            result=oauth.hashtags('modamasculina')
            again=oauth.hashtags('modamasculina')
        self.assertEqual(result['sample_count'],2)
        self.assertEqual(result['data'][0]['interactions'],15)
        self.assertIsNone(result['data'][1]['likes'])
        self.assertTrue(again['cached'])
        self.assertEqual(api.call_count,2)
        for tag in ('roupa masculina','x','../test','https://evil.test',None):
            with self.assertRaises(ValueError):oauth.hashtags(tag)

if __name__ == '__main__': unittest.main()
