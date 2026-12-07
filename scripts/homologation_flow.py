"""Opt-in live acceptance flow with two pre-provisioned, disposable identities.

Only the dedicated homologation project is allowed. Creates synthetic business
records and calls Gemini (billable). Never prints credentials, JWTs or payloads.
Provision/delete identities separately; see docs/HOMOLOGACAO_FLUXO.md.
"""
import argparse
import datetime
import json
import os
from pathlib import Path
import sys
import threading
import uuid
import urllib.request
import urllib.error
from http.server import ThreadingHTTPServer

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--run-live', action='store_true', required=True)
    parser.add_argument('--env-file', type=Path, required=True)
    parser.add_argument('--accounts-file', type=Path, required=True)
    parser.add_argument('--output', type=Path, default=ROOT/'homologation-flow-results.json')
    args = parser.parse_args()
    allowed = {'SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY', 'GEMINI_API_KEY',
               'GEMINI_MODEL', 'AI_PROVIDER', 'MODEL_API_KEY', 'MUSE_MODEL', 'SM_WRITE_SECRET'}
    for line in args.env_file.read_text(encoding='utf-8').splitlines():
        if '=' in line and not line.lstrip().startswith('#'):
            key, value = line.split('=', 1)
            if key.strip() in allowed:
                os.environ[key.strip()] = value.strip()
    if os.environ.get('SUPABASE_URL') != 'https://tczkdeoxbfencefrhnpv.supabase.co':
        raise SystemExit('Only the dedicated homologation project is allowed')
    accounts = json.loads(args.accounts_file.read_text(encoding='utf-8'))
    if len(accounts) != 2 or accounts[0]['id'] == accounts[1]['id']:
        raise SystemExit('Two distinct disposable identities are required')
    import db
    import server_rc
    sessions = []
    results = []
    stage = 'login'
    diagnostics = {}
    server = ThreadingHTTPServer(('127.0.0.1', 0), server_rc.Handler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()

    def passed(name):
        results.append({'test': name, 'status': 'PASS'})

    def check(condition):
        if not condition:
            raise AssertionError('Acceptance assertion failed')

    def denied(fn):
        try:
            value = fn()
        except ValueError:
            return
        check(value == [])

    def backend(token, route, body, expected=200):
        request = urllib.request.Request(
            'http://127.0.0.1:'+str(server.server_port)+'/api/'+route,
            data=json.dumps(body).encode(),
            headers={'Content-Type': 'application/json', 'Authorization': 'Bearer '+token})
        try:
            with urllib.request.urlopen(request, timeout=180) as response:
                status, raw = response.status, response.read()
        except urllib.error.HTTPError as error:
            with error:
                status, raw = error.code, error.read()
        diagnostics['http_status'] = status
        parsed = json.loads(raw)
        diagnostics['result_status'] = parsed.get('status') if isinstance(parsed, dict) else None
        check(status == expected)
        return parsed

    try:
        for account in accounts:
            session = db.call('/auth/v1/token?grant_type=password', method='POST',
                              payload={'email': account['email'], 'password': account['password']})
            sessions.append(session)
            user = db.call('/auth/v1/user', session['access_token'])
            check(user['id'] == account['id'])
            check(user.get('user_metadata', {}).get('fixture') == 'socialmatch-homologation-20261204')
        a, b = [s['access_token'] for s in sessions]
        passed(stage)
        stage = 'company_catalog_consent'
        fixtures = []
        for token in (a, b):
            company = db.call('/rest/v1/sm_companies', token, 'POST',
                              {'name': 'Homologação descartável '+str(uuid.uuid4())})[0]['id']
            product = db.call('/rest/v1/sm_products', token, 'POST',
                              {'company_id': company, 'name': 'Camisa masculina de algodão',
                               'description': 'Camisa masculina branca de algodão para comprar e usar no trabalho',
                               'price': 99, 'stock': 10})[0]['id']
            consent = db.call('/rest/v1/sm_consents', token, 'POST',
                              {'company_id': company, 'subject_ref': 'adulto-ficticio',
                               'adult_confirmed': True, 'consent': True,
                               'evidence': 'Fixture sintética de homologação; nenhuma pessoa real'})[0]['id']
            fixtures.append((company, product, consent))
        ca, pa, sa = fixtures[0]
        cb, pb, sb = fixtures[1]
        passed(stage)
        stage = 'cross_tenant_reads_and_writes'
        for owner, foreign in ((a, fixtures[1]), (b, fixtures[0])):
            company, product, consent = foreign
            check(db.call('/rest/v1/sm_companies?id=eq.'+company, owner) == [])
            for table in ('sm_products', 'sm_consents', 'sm_leads', 'sm_recommendations', 'sm_reviews', 'sm_stage_history', 'sm_finance_daily'):
                check(db.call('/rest/v1/'+table+'?company_id=eq.'+company, owner) == [])
            denied(lambda: db.call('/rest/v1/sm_products?id=eq.'+product, owner, 'PATCH', {'price': 1}))
            denied(lambda: db.call('/rest/v1/sm_consents?id=eq.'+consent, owner, 'PATCH', {'consent': False}))
            denied(lambda: db.call('/rest/v1/sm_products', owner, 'POST',
                                  {'company_id': company, 'name': 'invasao', 'price': 1, 'stock': 1}))
            check(backend(owner, 'rag', {'company_id': company, 'consent_id': consent,
                                        'text': 'Quero comprar camisa', 'intent': 'auto'})['status'] == 'blocked')
            backend(owner, 'index-product', {'company_id': company, 'product_id': product}, expected=400)
        passed(stage)
        stage = 'real_embedding_and_index'
        for token, (company, product, _) in zip((a, b), fixtures):
            check(backend(token, 'index-product', {'company_id': company, 'product_id': product})['status'] == 'indexed')
        passed(stage)
        stage = 'gemini_rag_persistence'
        request_id = str(uuid.uuid4())
        result = backend(a, 'rag', {'company_id': ca, 'consent_id': sa,
                                   'text': 'Quero comprar camisa masculina branca de algodão para usar no trabalho',
                                   'intent': 'auto', 'request_id': request_id})
        check(result.get('status') == 'pending_human_approval')
        check(result['lead_score'] == 90 and result['request_id'] == request_id)
        recs = db.call('/rest/v1/sm_recommendations?company_id=eq.'+ca, a)
        check(len(recs) == 1)
        rec = recs[0]['id']
        check(db.call('/rest/v1/sm_recommendations?id=eq.'+rec, b) == [])
        denied(lambda: db.call('/rest/v1/rpc/sm_review_recommendation', b, 'POST',
                              {'p_company': ca, 'p_recommendation': rec, 'p_decision': 'approved'}))
        passed(stage)
        stage = 'idempotence_and_integrity'
        repeated = db.call('/rest/v1/rpc/sm_record_recommendation', a, 'POST',
                           {'p_company': ca, 'p_consent': sa, 'p_request': request_id,
                            'p_result': result, 'p_write_secret': os.environ['SM_WRITE_SECRET']})
        check(repeated == result)
        check(len(db.call('/rest/v1/sm_recommendations?company_id=eq.'+ca, a)) == 1)
        leads = db.call('/rest/v1/sm_leads?company_id=eq.'+ca, a)
        check(len(leads) == 1 and leads[0]['score'] == 90)
        lead = leads[0]['id']
        denied(lambda: db.call('/rest/v1/sm_leads?id=eq.'+lead, a, 'PATCH', {'score': 100}))
        passed(stage)
        stage = 'human_review_crm_bi'
        db.call('/rest/v1/rpc/sm_review_recommendation', a, 'POST',
                {'p_company': ca, 'p_recommendation': rec, 'p_decision': 'approved'})
        check(db.call('/rest/v1/sm_reviews?recommendation_id=eq.'+rec, a)[0]['decision'] == 'approved')
        db.call('/rest/v1/sm_leads?id=eq.'+lead, a, 'PATCH', {'stage': 'convertido'})
        today = datetime.datetime.now(datetime.timezone.utc).date().isoformat()
        report = backend(a, 'bi', {'company_id': ca, 'start': today, 'end': today})
        check(report['metrics']['converted'] == 1 and report['metrics']['conversion_events'] == 1)
        backend(b, 'bi', {'company_id': ca, 'start': today, 'end': today}, expected=403)
        passed(stage)
        stage = 'revocation_blocks_new_analysis'
        db.call('/rest/v1/sm_consents?id=eq.'+sa, a, 'PATCH', {'consent': False})
        check(backend(a, 'rag', {'company_id': ca, 'consent_id': sa,
                               'text': 'Quero comprar camisa', 'intent': 'auto'})['status'] == 'blocked')
        passed(stage)
    except Exception as error:
        import traceback
        frames = traceback.extract_tb(error.__traceback__)
        results.append({'test': stage, 'status': 'FAIL', 'error_type': type(error).__name__,
                        'line': frames[-2 if len(frames)>1 else -1].lineno,
                        **diagnostics})
    finally:
        for session in sessions:
            try:
                db.call('/auth/v1/logout?scope=local', session['access_token'], 'POST', {})
            except Exception:
                results.append({'test': 'logout', 'status': 'FAIL'})
        server.shutdown()
        server.server_close()
        thread.join()
        args.output.write_text(json.dumps(results, indent=2)+'\n', encoding='utf-8')
        print(json.dumps(results, indent=2))
    return 0 if all(r['status'] == 'PASS' for r in results) else 1


if __name__ == '__main__':
    sys.exit(main())
