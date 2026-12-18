/* Local loading presentation only; no production API or bank calls. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('C:/Users/vchaves/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const root=path.resolve(__dirname,'..'),out=path.join(root,'outputs/rooster-loading-20261218');fs.mkdirSync(out,{recursive:true});
const html=`<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="assets/css/app.css"><link rel="stylesheet" href="assets/css/indicator-subreport.css"><link rel="stylesheet" href="assets/css/loading-rooster.css"></head><body><main class="app-shell"><header class="page-header"><h1>Desempenho</h1><div class="header-toolbar"><div class="update-meta"><span>Última atualização</span><strong>18/12/2026 08:00</strong></div></div></header><p id="localStatus">Carregando registros…</p><table><tbody><tr><td id="cell">Consultando…</td></tr></tbody></table><div id="indicadores"><a href="detalhes.html?indicador=ca">Detalhes</a></div></main><script src="assets/js/api.js"></script><script src="assets/js/indicator-subreport.js"></script><script src="assets/js/loading-rooster.js"></script></body></html>`;
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  const page=await browser.newPage(),errors=[];let apiCalls=0;page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',async route=>{
   const u=new URL(route.request().url());
   if(u.hostname!=='local.test'){apiCalls++;return route.abort();}
   if(u.pathname==='/index.html')return route.fulfill({contentType:'text/html',body:html});
   if(u.pathname==='/detalhes.html'){
    await new Promise(resolve=>setTimeout(resolve,450));
    return route.fulfill({contentType:'text/html',body:'<!doctype html><html><head><meta charset="utf-8"></head><body><p id="childStatus">Carregando detalhamento…</p></body></html>'});
   }
   const file=path.join(root,u.pathname.slice(1));
   try{return route.fulfill({body:fs.readFileSync(file),contentType:file.endsWith('.js')?'application/javascript':file.endsWith('.css')?'text/css':file.endsWith('.svg')?'image/svg+xml':'application/octet-stream'});}catch{return route.fulfill({status:404,body:''});}
  });
  await page.goto('http://local.test/index.html');
  await page.locator('#localStatus.zoo-loading-mark').waitFor();
  assert.equal(await page.locator('#cell').evaluate(el=>el.classList.contains('zoo-loading-mark')),true);
  await page.evaluate(()=>{window.stop1=ApiActivity.begin();window.stop2=ApiActivity.begin();});
  await page.locator('#apiFilterProgress.zoo-loading-mark').waitFor({state:'visible'});
  const first=await page.locator('#localStatus').screenshot();await page.waitForTimeout(180);const second=await page.locator('#localStatus').screenshot();assert.notEqual(Buffer.compare(first,second),0,'SVG animation should move');
  for(const width of [1440,768,390,320]){
   await page.setViewportSize({width,height:900});
   for(const theme of ['light','dark']){
    await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    await page.screenshot({path:path.join(out,`small-${width}-${theme}.png`)});
   }
  }
  await page.evaluate(()=>{stop1();});assert.ok(await page.locator('#apiFilterProgress').isVisible());
  await page.evaluate(()=>{stop2();stop2();document.getElementById('localStatus').textContent='Consulta concluída';document.getElementById('cell').textContent='123';});
  await page.waitForFunction(()=>!document.getElementById('localStatus').classList.contains('zoo-loading-mark'));
  assert.equal(await page.locator('#cell').evaluate(el=>el.classList.contains('zoo-loading-mark')),false);
  assert.equal(await page.locator('#apiFilterProgress').isVisible(),false);
  await page.locator('#indicadores a').click();await page.locator('.zoo-loading-stage').waitFor({state:'visible'});
  assert.ok(await page.locator('.zoo-loading-stage').evaluate(el=>parseFloat(getComputedStyle(el,'::before').width)>=48));
  await page.screenshot({path:path.join(out,'opening-mobile.png')});
  await page.locator('.zoo-loading-stage').waitFor({state:'hidden'});
  const child=page.frameLocator('.indicator-subreport iframe');await child.locator('#childStatus.zoo-loading-mark').waitFor();
  await page.locator('.subreport-back').click();assert.equal(await page.locator('.indicator-subreport').isVisible(),false);
  await page.emulateMedia({reducedMotion:'reduce'});await page.evaluate(()=>document.getElementById('localStatus').textContent='Carregando…');await page.locator('#localStatus.zoo-loading-mark').waitFor();
  assert.match(await page.locator('#localStatus').evaluate(el=>getComputedStyle(el,'::before').backgroundImage),/rooster-loading-static/);
  await page.waitForTimeout(100);
  assert.deepEqual(errors,[]);assert.equal(apiCalls,0);
  console.log(JSON.stringify({result:'PASS',animatedSVG:true,inline:true,table:true,concurrency:true,cleanup:true,subreportStage:true,embeddedStatus:true,reducedMotion:true,themes:2,viewports:[1440,768,390,320],apiCalls,errors}));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
