/* Navegador real, fonte e servidor simulados; nenhuma chamada externa ou carga. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const {chromium}=require('C:/Users/vchaves/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const root=path.resolve(__dirname,'..'),out=path.join(root,'outputs/consumo-medio-racao-20261126');
const sandbox={window:{}};vm.runInNewContext(fs.readFileSync(path.join(root,'assets/js/consumo-racao-demo.js'),'utf8'),sandbox);
const fixture=JSON.parse(JSON.stringify(sandbox.window.ConsumoRacaoDemo));delete fixture.demonstracao;fixture.atualizado_em='2026-11-26T08:04:00-03:00';
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1100}}),errors=[],calls=[];let mode='pending';
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',async route=>{
   const url=new URL(route.request().url());
   if(url.hostname.endsWith('workers.dev')){
    calls.push({url:route.request().url(),headers:route.request().headers()});
    if(url.pathname==='/api/portal/fabrica_racao/dados/metas'){
     const dados=[['fpi',.22],['fin',1],['fci',1],['fc2',1],['fab',1.9]].map(([phase,valor_meta])=>({indicador_codigo:`plano_0001_${phase}_cons_ave`,ativo:true,tela:'consumo-medio-racao',unidade:'kg/ave',tabela_origem:'fabrica_racao.consumo_medio_racao',referencia_mes:'2026-01-01',valor_meta}));
     return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({esquema:'fabrica_racao',tabela:'metas',dados,total:5,pagina:1,tamanho:500,total_paginas:1})});
    }
    if(mode.startsWith('portal')){
     const all=mode==='portal-empty'?[]:fixture.dados.map(row=>({...row,chave_hash:row.registro_id,importado_em:'2026-11-26T09:02:36.703746-03:00'}));
     const pagina=Number(url.searchParams.get('pagina')),tamanho=32;
     assert.equal(url.pathname,'/api/portal/fabrica_racao/dados/consumo_medio_racao');assert.equal(url.searchParams.get('tamanho'),'500');
     return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({esquema:'fabrica_racao',tabela:'consumo_medio_racao',colunas:Object.keys(fixture.dados[0]).concat(['chave_hash','importado_em']),dados:all.slice((pagina-1)*tamanho,pagina*tamanho),total:all.length,pagina,tamanho,total_paginas:Math.ceil(all.length/tamanho)})});
    }
    if(mode==='403')return route.fulfill({status:403,contentType:'application/json',body:'{"detail":"Negado"}'});
    if(mode==='503')return route.fulfill({status:503,contentType:'application/json',body:'{"detail":"Indisponivel"}'});
    if(mode==='loading')await new Promise(resolve=>setTimeout(resolve,700));
    const payload=mode==='empty'?{...fixture,total_registros:0,dados:[]}:mode==='partial'?{...fixture,completo:false}:fixture;
    return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(payload)});
   }
   if(url.hostname!=='localhost')return route.fulfill({status:404,body:''});
   const file=decodeURIComponent(url.pathname).replace(/^\//,'');
   try{let body=fs.readFileSync(path.join(root,file));
    if(file==='assets/js/consumo-racao-config.js'&&!mode.startsWith('portal'))body=Buffer.from(`window.ConsumoRacaoConfig=Object.freeze({mode:'${mode==='pending'?'pending':'api'}',snapshotEndpoint:'/api/test-only/consumo',requestParams:{},maxRecords:10000,contractVersion:'consumo-racao-snapshot-v1'});`);
    return route.fulfill({status:200,contentType:file.endsWith('.html')?'text/html':file.endsWith('.js')?'application/javascript':file.endsWith('.css')?'text/css':'application/octet-stream',body});
   }catch{return route.fulfill({status:404,body:''});}
  });

  fs.mkdirSync(out,{recursive:true});
  const url='http://localhost/consumo-medio-racao.html';
  await page.goto(url);await page.waitForFunction(()=>document.getElementById('feedState').dataset.state==='pending');
  assert.equal(calls.length,0);
  const links=(await page.locator('.side-nav-link').allTextContents()).map(text=>text.trim());assert.ok(links.includes('Consumo M\u00e9dio de Ra\u00e7\u00e3o'));assert.ok(!links.includes('F\u00f3rmulas'));
  await page.goto(url+'?demo=1');await page.waitForFunction(()=>Number(document.getElementById('feedRecords').textContent)>0);
  const defaultCount=Number(await page.locator('#feedRecords').textContent());
  await page.locator('#feedStart').evaluate(el=>{el.value=el.min;el.dispatchEvent(new Event('change',{bubbles:true}));});await page.waitForFunction(()=>document.getElementById('feedRecords').textContent==='64');
  assert.equal(await page.locator('#feedDemo').isVisible(),true);assert.equal(calls.length,0);
  assert.equal(await page.locator('#feed_nutricao,#feed_sexo').count(),0);
  assert.doesNotMatch(await page.locator('#feedDetailHead').textContent(),/Nutri\u00e7\u00e3o|Sexo/);
  for(const id of ['feedPhasesChart'])assert.ok(await page.locator('#'+id+' canvas').count(),id);
  await page.locator('[data-formula-mount="feed.ranking"] button').click();await page.locator('#indicatorFormulaDialog').waitFor({state:'visible'});
  await page.locator('#indicatorFormulaDialog .if-close').click();
  await page.locator('#feedNext').click();assert.equal(await page.locator('#feedPage').textContent(),'2 / 3');await page.locator('#feedPrev').click();
  await page.locator('#feed_fazenda .checkbox-multiselect-trigger').click();await page.locator('#feed_fazenda input[type=search]').fill('aguas');
  assert.equal(await page.locator('#feed_fazenda [data-filter-option]:visible input:not([data-all])').count(),1);
  await page.locator('#feed_fazenda input[value="DEMO01"]').check();await page.waitForFunction(()=>document.getElementById('feedRecords').textContent==='16');
  await page.locator('#limparFeedFiltros').click();await page.waitForFunction(count=>Number(document.getElementById('feedRecords').textContent)===count,defaultCount);
  await page.locator('[data-ranking-phase="fase_inicial"]').click();assert.equal(await page.locator('[data-ranking-phase="fase_inicial"]').getAttribute('aria-pressed'),'true');
  await page.locator('[data-ranking-phase="consumo_total"]').click();await page.locator('#feedRankingOrder').click();
  for(const width of [1440,768,390]){
   await page.setViewportSize({width,height:950});await page.waitForTimeout(200);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+width);
   for(const theme of ['light','dark']){
    await page.evaluate(value=>document.documentElement.dataset.theme=value,theme);
    await page.screenshot({path:path.join(out,'sync-'+width+'-'+theme+'.png'),fullPage:true});
   }
   if(width===390){
    await page.locator('.mobile-filter-toggle').click();await page.locator('#feed_linhagens .checkbox-multiselect-trigger').click();await page.locator('#feed_linhagens input[value=ROSS]').check();
    await page.locator('.mobile-filter-apply').click();await page.waitForFunction(()=>Number(document.getElementById('feedRecords').textContent)<64);
   }
  }
  await page.setViewportSize({width:1440,height:1000});await page.evaluate(()=>sessionStorage.setItem('granjabi_auth_token','synthetic-test-only'));
  for(const next of ['loading','empty','partial','403','503']){
   mode=next;await page.goto(url);
   if(next==='loading'){await page.waitForFunction(()=>Number(document.getElementById('feedRecords').textContent)>0);assert.equal(await page.locator('#feedUpdated').textContent(),'26/11/2026 08:04');}
   else await page.waitForFunction(expected=>document.getElementById('feedState').dataset.state===expected,next==='empty'?'empty':'error');
   assert.equal(await page.locator('#feedDemo').isVisible(),false);
  }
  mode='portal';await page.reload();await page.waitForFunction(()=>Number(document.getElementById('feedRecords').textContent)>0);
  assert.equal(await page.locator('#feedUpdated').textContent(),'26/11/2026 09:02');
  await page.waitForFunction(()=>document.querySelectorAll('#feedDetailRows td[class*=feed-target-]').length>0);
  assert.ok(await page.locator('#feedRankingChart canvas').count());
  assert.equal(calls.at(-1).headers.authorization,'Bearer synthetic-test-only');
  assert.deepEqual(errors,[]);
  console.log('PASS: source screen integrated; charts, ranking phases, fx modal, cascading search, pagination, 1440/768/390, themes, mobile apply, error/empty/loading, authenticated paginated API; no external requests.');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
