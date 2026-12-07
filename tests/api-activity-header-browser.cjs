/* Apenas HTML/CSS e controle de atividade; nenhuma API ou banco real. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('C:/Users/vchaves/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const root=path.resolve(__dirname,'..'),out=path.join(root,'outputs/aviso-filtros-cabecalho-20261207');fs.mkdirSync(out,{recursive:true});
const pages=['index.html','detalhes.html','lotes.html','historico.html','gpd-por-fase.html','acompanhamento-mortalidades.html','diferenca-aves-abatidas.html','consumo-medio-racao.html','formulas.html'];
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  const page=await browser.newPage(),errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',async route=>{
   const url=new URL(route.request().url());if(url.hostname!=='localhost')return route.fulfill({status:404,body:''});
   const name=decodeURIComponent(url.pathname.slice(1));
   try{let body=fs.readFileSync(path.join(root,name));if(name.endsWith('.html'))body=Buffer.from(body.toString('utf8').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,''));
    return route.fulfill({status:200,contentType:name.endsWith('.html')?'text/html':name.endsWith('.css')?'text/css':name.endsWith('.js')?'application/javascript':'application/octet-stream',body});
   }catch{return route.fulfill({status:404,body:''});}
  });
  for(const name of pages){
   await page.goto('http://localhost/'+name);await page.addScriptTag({path:path.join(root,'assets/js/api.js')});
   for(const width of [1440,768,390]){
    await page.setViewportSize({width,height:900});
    for(const theme of ['light','dark']){
     await page.evaluate(theme=>{document.documentElement.dataset.theme=theme;window.finishFirst=ApiActivity.begin();window.finishSecond=ApiActivity.begin();},theme);
     const notice=page.locator('#apiFilterProgress');assert.equal(await notice.count(),1);assert.equal(await notice.isVisible(),true);
     assert.equal(await notice.getAttribute('role'),'status');assert.equal(await notice.getAttribute('aria-live'),'polite');
     const metrics=await notice.evaluate(el=>{const anchor=el.nextElementSibling,rect=el.getBoundingClientRect(),reference=anchor.querySelector('strong');return {position:getComputedStyle(el).position,right:rect.right,left:rect.left,anchorX:anchor.getBoundingClientRect().x,insideHeader:!!el.closest('.page-header,.lotes-compact-header'),anchor:anchor.classList.contains('update-meta'),font:getComputedStyle(el).fontSize,referenceFont:getComputedStyle(reference).fontSize,overlap:rect.right>anchor.getBoundingClientRect().left+1&&Math.abs(rect.y-anchor.getBoundingClientRect().y)<8};});
     assert.equal(metrics.position,'static');assert.equal(metrics.insideHeader,true);assert.equal(metrics.anchor,true);
     assert.ok(metrics.left>=-1&&metrics.right<=width+1,JSON.stringify({name,width,metrics}));
     if(width===1440){assert.equal(metrics.font,metrics.referenceFont);assert.equal(metrics.overlap,false);}
     await page.evaluate(()=>finishFirst());assert.equal(await notice.isVisible(),true);
     if(name==='index.html')await page.screenshot({path:path.join(out,`cabecalho-${width}-${theme}.png`)});
     await page.evaluate(()=>{finishSecond();finishSecond();});assert.equal(await notice.isVisible(),false);
     assert.equal(await notice.evaluate(el=>getComputedStyle(el).display),'flex');
     assert.ok(Math.abs((await notice.evaluate(el=>el.nextElementSibling.getBoundingClientRect().x))-metrics.anchorX)<1);
    }
   }
  }
  await page.evaluate(async()=>{requestApi=async()=>{throw new ApiError('Negado',403);};try{await apiGet('/api/test-only');}catch(_){}});
  assert.equal(await page.locator('#apiFilterProgress').isVisible(),false);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({result:'PASS',screens:pages,viewports:[1440,768,390],themes:2,besideLastUpdate:true,sizeMatchesHeader:true,noHeaderShiftWhenFinished:true,concurrentActivity:true,idempotentFinish:true,errorClearsActivity:true,errors}));
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
