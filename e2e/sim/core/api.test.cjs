'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const api = require('../api.cjs');
test('defineModule valida contrato mínimo e reserva schema', () => {
 const mod=api.defineModule({name:'demo',schema:999,scenarios:[{name:'um',run:async()=>{}}]});
 assert.equal(mod.schema,api.SCHEMA); assert.equal(mod.title,'demo');
});
test('defineModule rejeita cenário sem run',()=>assert.throws(()=>api.defineModule({name:'x',scenarios:[{name:'y'}]}),/run deve ser função/));
test('defineModule rejeita cenários duplicados e definições inválidas',()=>{
 assert.throws(()=>api.defineModule(null),/definição obrigatória/);
 assert.throws(()=>api.defineModule({name:'x',scenarios:[{name:'a',run:async()=>{}},{name:'a',run:async()=>{}}]}),/cenário duplicado/);
});
test('registerModule recusa duplicata',()=>{
 api.registerModule({name:'unico',scenarios:[{name:'a',run:async()=>{}}]});
 assert.throws(()=>api.registerModule({name:'unico',scenarios:[{name:'b',run:async()=>{}}]}),/duplicado/);
 assert.ok(api.listModules().some(m=>m.name==='unico'));
});
test('listModules carrega módulos internos sob demanda',()=>{
 const names=api.listModules().map(m=>m.name);
 for(const name of ['inicio','caixa','pockets','invest','profile']) assert.ok(names.includes(name),name);
 assert.equal(api.listModules().length,names.length);
});
test('módulos aderem ao schema da API',()=>{
 for(const file of ['inicio.sim.cjs','caixa.sim.cjs','pockets.sim.cjs','invest.sim.cjs','profile.sim.cjs']){
  const mod=require('../modules/'+file); assert.equal(mod.schema,api.SCHEMA); assert.ok(mod.scenarios.length>0);
 }
});
test('API pública expõe presets e normalização de ambiente',()=>{
 assert.ok(api.VIEWPORTS['mobile-390']); assert.equal(api.normalizeViewport('mobile-390').width,390);
 assert.deepEqual(api.mediaFeatures({reducedMotion:'reduce'}),[{name:'prefers-reduced-motion',value:'reduce'}]);
});
test('createContext separa ações do núcleo e do adaptador',()=>{
 const page={mouse:{},keyboard:{}};
 const ctx=api.createContext({page,step:async()=>{},adapter:{name:'fake',actions:{minhaAcao:()=>42}}});
 for(const name of ['fillFields','selectFields','readFields','clickAndWait']) assert.equal(typeof ctx.actions[name],'function',name);
 assert.equal(ctx.app.actions.minhaAcao(),42); assert.equal(ctx.core.actions.minhaAcao,undefined);
});
test('createContext rejeita colisões entre adaptador e núcleo',()=>{
 const page={mouse:{},keyboard:{}};
 assert.throws(()=>api.createContext({page,step:async()=>{},adapter:{name:'fake',actions:{fillFields:()=>{}}}}),/tenta sobrescrever ações do SIM: fillFields/);
});
test('createContext valida contrato do adaptador',()=>{
 const page={mouse:{},keyboard:{}};
 assert.throws(()=>api.createContext({page,step:async()=>{},adapter:{}}),/adapter deve oferecer actions/);
 assert.throws(()=>api.createContext({page,step:async()=>{},adapter:{actions:{invalid:true}}}),/ação inválida/);
});
