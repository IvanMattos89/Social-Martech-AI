import {PGlite} from '@electric-sql/pglite';
import {vector} from '@electric-sql/pglite-pgvector';
import {readFile, readdir} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import test, {before, after} from 'node:test';
import assert from 'node:assert/strict';

const pg = new PGlite({extensions: {vector}});
const root = new URL('../../', import.meta.url);
const owner = randomUUID(), stranger = randomUUID(), company = randomUUID(), otherCompany = randomUUID();
const consent = randomUUID(), product = randomUUID(), request = randomUUID();
const secret = 'isolated-test-only-'.repeat(3);
const snapshot = {id:product, name:'Tênis', description:'Calçado esportivo', price:'99.00', available:true};
const result = {status:'pending_human_approval', intent_observed:'compra', generation_model:'mock', lead_score:1,
  recommendation:{product_ids:[product]}, catalog_snapshot:[snapshot], offer:{message:'Tênis — R$ 99,00'}};

async function asUser(user, fn, role='authenticated') {
  await pg.exec('begin; set local role '+role);
  await pg.query("select set_config('request.jwt.claim.sub',$1,true)",[user || '']);
  try { return await fn(); } finally { await pg.exec('rollback'); }
}
async function record(value=result, key=secret, requestId=request, companyId=company, consentId=consent) {
  const r=await pg.query('select public.sm_record_recommendation($1,$2,$3,$4::jsonb,$5) as result',[companyId,consentId,requestId,JSON.stringify(value),key]);
  return r.rows[0].result;
}
async function fails(fn, pattern) {
  await pg.exec('savepoint expected_failure');
  try { await assert.rejects(fn, pattern); }
  finally { await pg.exec('rollback to savepoint expected_failure; release savepoint expected_failure'); }
}
before(async()=>{
  // Simulate Supabase's auth schema/roles; all application SQL is loaded unchanged.
  await pg.exec(`create role anon; create role authenticated;
    create schema auth; create schema extensions;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    grant usage on schema auth,public,extensions to authenticated,anon;`);
  for (const file of ['sql/setup.sql','sql/upgrade_v05.sql','sql/upgrade_v08.sql','sql/upgrade_v09.sql','sql/upgrade_v10.sql'])
    await pg.exec(await readFile(new URL(file,root),'utf8'));
  for (const file of (await readdir(new URL('supabase/migrations/',root))).filter(f=>f.endsWith('.sql')).sort())
    await pg.exec(await readFile(new URL('supabase/migrations/'+file,root),'utf8'));
  // upgrade_v11 roda depois da migração de integridade (usa sm_private).
  await pg.exec(await readFile(new URL('sql/upgrade_v11.sql',root),'utf8'));
  await pg.query('insert into auth.users values($1),($2)',[owner,stranger]);
  await pg.query('insert into public.sm_companies(id,owner_id,name) values($1,$2,$3),($4,$5,$6)',[company,owner,'Empresa A',otherCompany,stranger,'Empresa B']);
  await pg.query('insert into public.sm_consents(id,company_id,subject_ref,adult_confirmed,consent,evidence) values($1,$2,$3,true,true,$4)',[consent,company,'ficticio','teste']);
  await pg.query('insert into public.sm_products(id,company_id,name,description,price,stock) values($1,$2,$3,$4,99,3)',[product,company,snapshot.name,snapshot.description]);
  await pg.query("insert into sm_private.backend_keys(secret_hash) values(sha256(convert_to($1,'UTF8')))",[secret]);
});
after(()=>pg.close());

test('all scripts can be applied twice without changing data',async()=>{
  const counts=async()=>({companies:(await pg.query('select * from public.sm_companies')).rows.length,consents:(await pg.query('select * from public.sm_consents')).rows.length,products:(await pg.query('select * from public.sm_products')).rows.length});
  const before=await counts();
  for (const file of ['sql/setup.sql','sql/upgrade_v05.sql','sql/upgrade_v08.sql','sql/upgrade_v09.sql','sql/upgrade_v10.sql'])
    await pg.exec(await readFile(new URL(file,root),'utf8'));
  for (const file of (await readdir(new URL('supabase/migrations/',root))).filter(f=>f.endsWith('.sql')).sort())
    await pg.exec(await readFile(new URL('supabase/migrations/'+file,root),'utf8'));
  // upgrade_v11 roda depois da migração de integridade (usa sm_private).
  await pg.exec(await readFile(new URL('sql/upgrade_v11.sql',root),'utf8'));
  assert.deepEqual(await counts(),before);
});
test('owner sees only their company; stranger cannot read products or consent',async()=>{
  await asUser(owner,async()=>assert.equal((await pg.query('select id from public.sm_companies')).rows.length,1));
  await asUser(stranger,async()=>{
    assert.equal((await pg.query('select * from public.sm_products')).rows.length,0);
    assert.equal((await pg.query('select * from public.sm_consents')).rows.length,0);
    await fails(()=>record(),/Empresa inacessível/);
    await fails(()=>pg.query('insert into public.sm_products(company_id,name,description,price,stock) values($1,$2,$3,1,1)',[company,'x','x']),/row-level security/);
  });
});
test('anon cannot call the writer or read tenant tables',()=>asUser(null,async()=>{
  await fails(()=>record(),/permission denied/);
  await fails(()=>pg.query('select * from public.sm_products'),/permission denied/);
},'anon'));
test('owner cannot insert results, write scores or read backend secret',()=>asUser(owner,async()=>{
  await fails(()=>pg.query('insert into public.sm_recommendations(company_id,consent_id,result) values($1,$2,$3)',[company,consent,'{}']),/permission denied/);
  await fails(()=>pg.query('update public.sm_leads set score=100'),/permission denied/);
  await fails(()=>pg.query('select * from sm_private.backend_keys'),/permission denied/);
  await fails(()=>record(result,'wrong'),/Escrita exclusiva/);
}));
test('owner cannot delete a consent; the audit trail survives',()=>asUser(owner,async()=>{
  await fails(()=>pg.query('delete from public.sm_consents'),/permission denied/);
  assert.equal((await pg.query('select * from public.sm_consents')).rows.length,1);
}));
test('backend derives score and provenance, retries are idempotent, CRM changes are audited',()=>asUser(owner,async()=>{
  const saved=await record();
  assert.equal(saved.lead_score,90);assert.equal(saved.provenance.actor_id,owner);
  assert.deepEqual(await record(),saved);
  assert.equal((await pg.query('select * from public.sm_recommendations')).rows.length,1);
  await pg.query("update public.sm_leads set stage='qualificado'");
  const events=(await pg.query('select * from public.sm_stage_history order by created_at,id')).rows;
  assert.equal(events.length,2);assert.ok(events.some(e=>e.old_stage==='novo'&&e.new_stage==='qualificado'));
  await fails(()=>pg.query("update public.sm_stage_history set new_stage='convertido'"),/permission denied/);
}));
test('changed price, deleted product and zero stock reject generation and leave no partial lead',()=>asUser(owner,async()=>{
  for(const query of ["update public.sm_products set price=100",'update public.sm_products set stock=0','delete from public.sm_products']) {
    await pg.exec('savepoint catalog_change');
    await pg.exec(query);await fails(()=>record(),/Catálogo alterado/);
    assert.equal((await pg.query('select * from public.sm_leads')).rows.length,0);
    assert.equal((await pg.query('select * from public.sm_recommendations')).rows.length,0);
    await pg.exec('rollback to savepoint catalog_change; release savepoint catalog_change');
  }
}));
test('revoked consent cannot generate and cannot be restored',()=>asUser(owner,async()=>{
  await pg.exec('update public.sm_consents set consent=false');
  await fails(()=>record(),/Consentimento indisponível/);
  await fails(()=>pg.exec('update public.sm_consents set consent=true,revoked_at=null'),/Autorização revogada/);
}));
test('human review is immutable and cannot approve a stale offer',()=>asUser(owner,async()=>{
  await record();
  const id=(await pg.query('select id from public.sm_recommendations')).rows[0].id;
  await pg.exec('savepoint unavailable; update public.sm_products set stock=0');
  await fails(()=>pg.query("select public.sm_review_recommendation($1,$2,'approved')",[company,id]),/Catálogo alterado/);
  await pg.exec('rollback to savepoint unavailable; release savepoint unavailable');
  await pg.query("select public.sm_review_recommendation($1,$2,'approved')",[company,id]);
  assert.equal((await pg.query('select decision from public.sm_reviews')).rows[0].decision,'approved');
  await fails(()=>pg.query("select public.sm_review_recommendation($1,$2,'rejected')",[company,id]),/duplicate key/);
  await fails(()=>pg.exec('delete from public.sm_reviews'),/permission denied/);
}));
test('snapshots must contain distinct selected products from the current tenant',()=>asUser(owner,async()=>{
  await fails(()=>record({...result,catalog_snapshot:[{...snapshot,id:randomUUID()}]}),/Produto não selecionado/);
  await fails(()=>record({...result,recommendation:{product_ids:[product,product]},catalog_snapshot:[snapshot,snapshot]}),/Produtos repetidos/);
  await fails(()=>record({...result,intent_observed:'invalid'}),/Intenção inválida/);
}));
test('an insert error rolls back lead, score and stage history atomically',async()=>{
  await pg.exec("begin; alter table public.sm_recommendations add constraint fail_for_test check(false) not valid; set local role authenticated");
  await pg.query("select set_config('request.jwt.claim.sub',$1,true)",[owner]);
  try{
    await fails(()=>record(),/fail_for_test/);
    assert.equal((await pg.query('select * from public.sm_leads')).rows.length,0);
    assert.equal((await pg.query('select * from public.sm_stage_history')).rows.length,0);
  }finally{await pg.exec('rollback');}
});
test('another tenant cannot review or read an existing recommendation',()=>asUser(owner,async()=>{
  await record();const id=(await pg.query('select id from public.sm_recommendations')).rows[0].id;
  await pg.query("select set_config('request.jwt.claim.sub',$1,true)",[stranger]);
  assert.equal((await pg.query('select * from public.sm_recommendations')).rows.length,0);
  await fails(()=>pg.query("select public.sm_review_recommendation($1,$2,'approved')",[company,id]),/Empresa inacessível/);
}));
test('salted writer key works and the old unsalted key still works',async()=>{
  const crypto=await import('node:crypto');
  const salt='a'.repeat(32);
  const salted=crypto.createHash('sha256').update(salt+secret).digest();
  await pg.query("update sm_private.backend_keys set secret_hash=$1, secret_salt=$2",[salted,salt]);
  await asUser(owner,async()=>assert.equal((await record(result,secret,randomUUID())).lead_score,90));
  await pg.query("update sm_private.backend_keys set secret_hash=sha256(convert_to($1,'UTF8')), secret_salt=null",[secret]);
  await asUser(owner,async()=>assert.equal((await record(result,secret,randomUUID())).lead_score,90));
});
test('LGPD delete removes only that subject data',async()=>{
  const other = randomUUID();
  await pg.query('insert into public.sm_consents(id,company_id,subject_ref,adult_confirmed,consent,evidence) values($1,$2,$3,true,true,$4)',[other,company,'outro','teste']);
  await pg.exec('begin; set local role authenticated');
  await pg.query("select set_config('request.jwt.claim.sub',$1,true)",[owner]);
  await record(result,secret,randomUUID(),company,other);
  await pg.exec('commit');
  assert.ok((await pg.query('select * from public.sm_recommendations')).rows.length>=1);
  await pg.query('delete from public.sm_consents where id=$1',[consent]);
  assert.equal((await pg.query('select * from public.sm_consents where subject_ref=$1',['ficticio'])).rows.length,0);
  assert.equal((await pg.query('select * from public.sm_recommendations r join public.sm_consents c on c.company_id=r.company_id and c.id=r.consent_id where c.subject_ref=$1',['outro'])).rows.length,1);
  // Restaura o consentimento principal para os testes seguintes não dependerem dele.
  await pg.query('insert into public.sm_consents(id,company_id,subject_ref,adult_confirmed,consent,evidence) values($1,$2,$3,true,true,$4)',[consent,company,'ficticio','teste']);
});
test('all privileged functions are private with fixed search paths',async()=>{
  const functions=(await pg.query("select n.nspname,p.proname,p.proconfig from pg_proc p join pg_namespace n on n.oid=p.pronamespace where p.prosecdef and n.nspname in ('public','sm_private')")).rows;
  assert.equal(functions.length,4);
  for(const fn of functions){assert.equal(fn.nspname,'sm_private');assert.ok(fn.proconfig.some(c=>c.startsWith('search_path=')));}
});
