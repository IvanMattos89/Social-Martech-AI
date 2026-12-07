import test from 'node:test';import assert from 'node:assert/strict';
import {productInput,companyInput,loginInput,consentInput,dateRange,financeInput,localAnalysis,checkLocalReview} from './forms.js';
import {csv} from './download.js';
test('product numeric, whitespace and size boundaries',()=>{
 for(const form of [{name:' ',description:'',price:'1',stock:'1'},{name:'x',description:'',price:'',stock:'1'},{name:'x',description:'',price:'1',stock:'1.5'},{name:'x'.repeat(201),description:'',price:'1',stock:'1'}])assert.throws(()=>productInput(form));
 assert.deepEqual(productInput({name:' x ',description:' y ',price:'0',stock:'0'}),{name:'x',description:'y',price:0,stock:0});
});
test('company, login and consent fields reject invalid input',()=>{
 assert.throws(()=>companyInput(' '));assert.throws(()=>companyInput('x'.repeat(121)));assert.equal(companyInput(' x '),'x');
 assert.throws(()=>loginInput('bad','password',false));assert.throws(()=>loginInput('x@y.com','123',true));assert.equal(loginInput(' x@y.com ','123456',true).email,'x@y.com');
 assert.throws(()=>consentInput('x','x',false,true));assert.throws(()=>consentInput(' ','x',true,true));assert.equal(consentInput('x','x',true,true).consent,true);
});
test('report rejects reversed, impossible, empty and oversized dates',()=>{
 for(const pair of [['','2026-01-01'],['2026-02-30','2026-03-01'],['2026-03-01','2026-02-01'],['2024-01-01','2026-01-01']])assert.throws(()=>dateRange(...pair));
 dateRange('2026-12-01','2026-12-02');assert.throws(()=>financeInput('2026-12-01','-1','0'));assert.throws(()=>financeInput('2026-12-01','','0'));assert.equal(financeInput('2026-12-01','0','0').revenue,'0');
});
test('demo analysis and review never manufacture unmatched products or bypass revocation',()=>{
 const products=[{id:'p',name:'Camisa masculina',description:'Algodão',price:99,stock:1}];
 assert.equal(localAnalysis('vestido feminino','pesquisa',products).status,'no_match');
 const result=localAnalysis('camisa masculina','compra',products);assert.equal(result.simulation,true);assert.equal(result.lead_score,90);
 const item={consent_id:'c',result},consents=[{id:'c',consent:true,adult_confirmed:true}];checkLocalReview(item,products,consents);
 assert.throws(()=>checkLocalReview(item,[{...products[0],stock:0}],consents));assert.throws(()=>checkLocalReview(item,products,[{...consents[0],revoked_at:'now'}]));
});
test('CSV preserves quoting and neutralizes formula prefixes',()=>{const result=csv([['=1+1','a"b',null,99]]);assert.ok(result.startsWith('\ufeff'));assert.ok(result.includes("'=1+1"));assert.ok(result.includes('a""b'));});

import {demoProducts} from './demoCatalog.js';
test('500 unique synthetic products and summer context',()=>{
 assert.equal(demoProducts.length,500);
 assert.equal(new Set(demoProducts.map(p=>p.id)).size,500);
 const r=localAnalysis('Achei interessante essa coleção de verão','auto',demoProducts);
 assert.equal(r.status,'pending_human_approval');assert.equal(r.intent_observed,'curiosidade');
 assert.ok(r.catalog_snapshot.every(p=>p.description.includes('Moda verão')));
 assert.ok(r.offer.message.includes('associação'));
});
test('automatic intent, budget and stock',()=>{
 const r=localAnalysis('Quero comprar camiseta até R$ 100','auto',demoProducts);
 assert.equal(r.intent_observed,'compra');assert.ok(r.catalog_snapshot.length<=3);
 assert.ok(r.catalog_snapshot.every(p=>p.price<=100 && p.stock>0));
 assert.equal(localAnalysis('camiseta até R$ 1','auto',demoProducts).status,'no_match');
 assert.equal(localAnalysis('Estou pesquisando calça','auto',demoProducts).intent_observed,'pesquisa');
});

test('jeans never silently substitutes chino',()=>{
 const r=localAnalysis('quero comprar uma calça jeans','auto',demoProducts);
 assert.equal(r.intent_observed,'compra');assert.equal(r.lead_score,90);
 assert.equal(r.status,'pending_human_approval');
 assert.ok(r.catalog_snapshot.every(p=>p.name.includes('jeans')));
 assert.equal(localAnalysis('calça jeans','auto',demoProducts.filter(p=>p.name.includes('chino'))).status,'no_match');
 assert.equal(localAnalysis('calça jeans até R$ 10','auto',demoProducts).status,'no_match');
});


test('generic menswear respects explicit catalog metadata, budget and stock',()=>{
 for (const query of ['roupa masculina','roupas masculinas','vestuário masculino']) {
  const r=localAnalysis(query,'auto',demoProducts);
  assert.equal(r.status,'pending_human_approval');
  assert.ok(r.catalog_snapshot.every(p=>p.description.includes('vestuario masculino')));
  if (query==='roupa masculina') assert.ok(r.offer.message.includes('Camiseta masculina'));
 }
 assert.equal(localAnalysis('roupa masculina','auto',[{id:'x',name:'Vestido feminino',description:'roupa feminina',stock:2,price:20}]).status,'no_match');
 assert.equal(localAnalysis('roupa masculina até R$ 1','auto',demoProducts).status,'no_match');
 assert.equal(localAnalysis('roupa masculina','auto',demoProducts.map(p=>({...p,stock:0}))).status,'no_match');
 assert.equal(localAnalysis('roupa feminina','auto',demoProducts).status,'no_match');
});
