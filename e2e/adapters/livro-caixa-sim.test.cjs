'use strict';
const test=require('node:test'); const assert=require('node:assert/strict');
const {createLivroCaixaAdapter}=require('./livro-caixa-sim.cjs');
function fakePage(){const calls=[];return {calls,click:async s=>calls.push(['click',s]),locator:()=>({count:async()=>0}),evaluate:async()=>{calls.push(['evaluate']);return 'viewCaixa';},waitForFunction:async(...args)=>{calls.push(['waitForFunction',...args.slice(1,2)]);return true;}};}
test('adaptador expõe nome e ações específicas do app',()=>{
 const a=createLivroCaixaAdapter(fakePage()); assert.equal(a.name,'livro-caixa');
 for(const n of ['openTab','openDrawer','closeDrawer','openPanel','closePanels','clickGuarded','waitPanelClosed','tapFab','waitForDataReady','activeTab']) assert.equal(typeof a.actions[n],'function',n);
});
test('adaptador e ações são imutáveis',()=>{const a=createLivroCaixaAdapter(fakePage());assert.equal(Object.isFrozen(a),true);assert.equal(Object.isFrozen(a.actions),true);});
test('closePanels usa fechamento global e aguarda',async()=>{const p=fakePage();await createLivroCaixaAdapter(p).actions.closePanels();assert.deepEqual(p.calls,[['evaluate'],['waitForFunction',null]]);});
test('openPanel aceita seletor ou locator e aguarda estado aberto',async()=>{const p=fakePage();await createLivroCaixaAdapter(p).actions.openPanel('#abrir','#painel',15_000);assert.deepEqual(p.calls,[['click','#abrir'],['waitForFunction','#painel']]);const locator={click:async()=>p.calls.push(['locator.click'])};await createLivroCaixaAdapter(p).actions.openPanel(locator,'#painel');assert.deepEqual(p.calls.slice(-2),[['locator.click'],['waitForFunction','#painel']]);await assert.rejects(()=>createLivroCaixaAdapter(p).actions.openPanel('','#painel'),/trigger deve ser seletor ou locator clicável/);await assert.rejects(()=>createLivroCaixaAdapter(p).actions.openPanel('#abrir','#painel',0),/timeout deve ser positivo/);});
test('activeTab lê a aba ativa',async()=>{const p=fakePage();assert.equal(await createLivroCaixaAdapter(p).actions.activeTab(),'viewCaixa');});

test('clickGuarded aguarda a trava do app antes de clicar',async()=>{const p=fakePage();await createLivroCaixaAdapter(p).actions.clickGuarded('#salvar');assert.deepEqual(p.calls.map(x=>x[0]),['waitForFunction','click']);assert.deepEqual(p.calls[1],['click','#salvar']);});
test('waitPanelClosed valida seletor e aguarda ausência do painel',async()=>{const p=fakePage();await createLivroCaixaAdapter(p).actions.waitPanelClosed('#panelPocket.open');assert.deepEqual(p.calls,[['waitForFunction','#panelPocket.open']]);await assert.rejects(()=>createLivroCaixaAdapter(p).actions.waitPanelClosed(''),/selector obrigatório/);});
