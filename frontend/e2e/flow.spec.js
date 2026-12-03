import {test,expect} from '@playwright/test';
const company='11111111-1111-4111-8111-111111111111', product='22222222-2222-4222-8222-222222222222', consent='33333333-3333-4333-8333-333333333333';

test('configure, create company, index catalog, authorize, analyze, review and move CRM lead',async({page})=>{
 const state={sm_companies:[],sm_products:[],sm_consents:[],sm_leads:[],sm_recommendations:[],sm_reviews:[]};
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/api/**',async route=>{
  const req=route.request(),path=new URL(req.url()).pathname,body=req.postDataJSON();let result={};
  if(path==='/api/platforms')result={platforms:['Instagram']};
  if(path==='/api/index-product'){state.sm_products[0].embedding_model='gemini-embedding-001';result={status:'indexed'};}
  if(path==='/api/rag'){
   expect(body.consent_id).toBe(consent);expect(body.request_id).toMatch(/^[\da-f-]{36}$/);
   result={status:'pending_human_approval',intent_observed:'pesquisa',lead_score:65,offer:{message:'Tênis — R$ 99,00'},catalog_snapshot:state.sm_products,provenance:{source:'socialmatch-backend'}};
   state.sm_recommendations.push({id:product,created_at:new Date().toISOString(),request_id:body.request_id,result});
   state.sm_leads.push({id:product,score:65,stage:'novo'});
  }
  await route.fulfill({json:result});
 });
 await page.route('https://example.supabase.co/**',async route=>{
  const req=route.request(),url=new URL(req.url()),body=req.postDataJSON();let result=[];
  if(url.pathname.startsWith('/auth/'))result={access_token:'fake-token',refresh_token:'fake-refresh',expires_in:3600};
  else if(url.pathname==='/rest/v1/rpc/sm_review_recommendation'){
   expect(body.p_decision).toBe('approved');state.sm_reviews.push({id:consent,recommendation_id:product,decision:'approved'});result=null;
  } else {
   const table=url.pathname.split('/').pop();expect(table in state).toBe(true);
   if(req.method()==='POST'){
    const id=table==='sm_companies'?company:table==='sm_consents'?consent:product;
    const row={...body,id};state[table].push(row);result=[row];
   } else if(req.method()==='PATCH'){
    Object.assign(state[table][0],body);result=[state[table][0]];
   } else result=state[table];
  }
  await route.fulfill({json:result});
 });
 await page.goto('/dashboard/');
 await expect(page.getByRole('heading',{name:'Comece por aqui'})).toBeVisible();
 await page.getByRole('button',{name:'Configurações',exact:true}).click();
 await page.getByLabel('URL',{exact:true}).fill('https://example.supabase.co');
 await page.getByLabel('Chave publishable').fill('sb_publishable_fake');
 await page.getByLabel('E-mail').fill('test@example.com');await page.getByLabel('Senha').fill('fake-password');
 await page.getByRole('button',{name:'Entrar',exact:true}).click();
 await page.getByPlaceholder('Nome da empresa').fill('Empresa de teste');
 await page.getByRole('button',{name:'Criar empresa',exact:true}).click();
 await expect(page.getByRole('alert')).toContainText('Empresa criada e selecionada');
 await page.getByRole('button',{name:'Catálogo',exact:true}).click();
 await page.getByLabel('Nome',{exact:true}).fill('Tênis');await page.getByLabel('Descrição',{exact:true}).fill('Calçado esportivo');
 await page.getByLabel('Preço',{exact:true}).fill('99');await page.getByLabel('Estoque',{exact:true}).fill('3');
 await page.getByRole('button',{name:'Cadastrar produto',exact:true}).click();
 await expect(page.getByText('Precisa de indexação',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Indexar RAG',exact:true}).click();
 await expect(page.getByText('Indexado para busca',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Autorizações',exact:true}).click();
 await page.getByPlaceholder('Referência pseudônima').fill('Pessoa fictícia');
 await page.getByPlaceholder('Referência da evidência').fill('Evidência fictícia');
 await page.getByLabel('Maioridade confirmada').check();await page.getByLabel('Autorização comercial').check();
 await page.getByRole('button',{name:'Registrar',exact:true}).click();
 await page.getByRole('button',{name:'Recomendações',exact:true}).click();
 await page.locator('select').nth(1).selectOption(consent);
 await page.getByPlaceholder('Necessidade expressa, sem dados pessoais').fill('Quero um tênis para correr');
 await page.getByRole('button',{name:'Analisar com Gemini',exact:true}).click();
 await expect(page.getByRole('button',{name:'Aprovar recomendação'})).toBeVisible();
 await page.getByRole('button',{name:'Aprovar recomendação'}).click();
 await expect(page.getByRole('alert')).toContainText('Revisão registrada');
 await page.getByRole('button',{name:'CRM',exact:true}).click();
 await page.getByLabel('Etapa do lead').selectOption('qualificado');
 await expect(page.getByLabel('Etapa do lead')).toHaveValue('qualificado');
 await page.getByRole('button',{name:'Configurações',exact:true}).click();
 await page.getByRole('button',{name:'Sair',exact:true}).click();
 await expect(page.getByText('DEMONSTRAÇÃO',{exact:true})).toBeVisible();
 expect(errors).toEqual([]);
});
