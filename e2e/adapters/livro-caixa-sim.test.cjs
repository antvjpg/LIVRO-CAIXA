'use strict';
const test=require('node:test'); const assert=require('node:assert/strict');
const {createLivroCaixaAdapter}=require('./livro-caixa-sim.cjs');
function fakePage(){const calls=[];return {calls,click:async s=>calls.push(['click',s]),locator:()=>({count:async()=>0}),evaluate:async()=>{calls.push(['evaluate']);return 'viewCaixa';},waitForFunction:async()=>{calls.push(['waitForFunction']);return true;}};}
test('adaptador expõe nome e ações específicas do app',()=>{
 const a=createLivroCaixaAdapter(fakePage()); assert.equal(a.name,'livro-caixa');
 for(const n of ['openTab','openDrawer','closeDrawer','openPanel','closePanels','tapFab','waitForDataReady','activeTab']) assert.equal(typeof a.actions[n],'function',n);
});
test('adaptador e ações são imutáveis',()=>{const a=createLivroCaixaAdapter(fakePage());assert.equal(Object.isFrozen(a),true);assert.equal(Object.isFrozen(a.actions),true);});
test('closePanels usa fechamento global e aguarda',async()=>{const p=fakePage();await createLivroCaixaAdapter(p).actions.closePanels();assert.deepEqual(p.calls,[['evaluate'],['waitForFunction']]);});
test('openPanel valida seletores e aguarda estado aberto',async()=>{const p=fakePage();await createLivroCaixaAdapter(p).actions.openPanel('#abrir','#painel');assert.deepEqual(p.calls,[['click','#abrir'],['waitForFunction']]);await assert.rejects(()=>createLivroCaixaAdapter(p).actions.openPanel('','#painel'),/triggerSelector obrigatório/);});
test('activeTab lê a aba ativa',async()=>{const p=fakePage();assert.equal(await createLivroCaixaAdapter(p).actions.activeTab(),'viewCaixa');});
