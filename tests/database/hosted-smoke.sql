-- Dedicated homologation only. Fixture identities and results are rolled back.
begin;
do $$
declare a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); c uuid:=gen_random_uuid(); s uuid:=gen_random_uuid(); p uuid:=gen_random_uuid(); request uuid:=gen_random_uuid(); value jsonb; saved jsonb; n integer;
 test_key text:='ephemeral-hosted-test-key-not-a-production-secret';
begin
 insert into auth.users(id) values(a),(b);
 update sm_private.backend_keys set secret_hash=sha256(convert_to(test_key,'UTF8'));
 perform set_config('request.jwt.claim.sub',a::text,true);
 set local role authenticated;
 insert into public.sm_companies(id,name) values(c,'SQL fixture');
 insert into public.sm_consents(id,company_id,subject_ref,adult_confirmed,consent,evidence) values(s,c,'Fictitious',true,true,'SQL test');
 insert into public.sm_products(id,company_id,name,description,price,stock) values(p,c,'Fixture','Test',99,1);
 value:=jsonb_build_object('status','pending_human_approval','intent_observed','compra','recommendation',jsonb_build_object('product_ids',jsonb_build_array(p::text)), 'catalog_snapshot',jsonb_build_array(jsonb_build_object('id',p,'name','Fixture','description','Test','price','99.00')));
 saved:=public.sm_record_recommendation(c,s,request,value,test_key);
 if (saved->>'lead_score')::integer<>90 then raise exception 'Score incorrect'; end if;
 perform public.sm_record_recommendation(c,s,request,value,test_key);
 select count(*) into n from public.sm_recommendations where company_id=c;
 if n<>1 then raise exception 'Duplicate'; end if;
 begin
  update public.sm_leads set score=100 where company_id=c;
  raise exception 'Score write was not denied';
 exception when insufficient_privilege then null; end;
 perform set_config('request.jwt.claim.sub',b::text,true);
 select count(*) into n from public.sm_products where company_id=c;
 if n<>0 then raise exception 'Cross-tenant read'; end if;
 begin
  perform public.sm_record_recommendation(c,s,gen_random_uuid(),value,test_key);
  raise exception 'Cross-tenant write was not denied';
 exception when insufficient_privilege then null; end;
 set local role anon;
 begin
  perform 1 from public.sm_products;
  raise exception 'Anon read was not denied';
 exception when insufficient_privilege then null; end;
 reset role;
end $$;
select 'passed: hosted SQL, two identities, anon, writer, score, idempotency' as result;
rollback;
