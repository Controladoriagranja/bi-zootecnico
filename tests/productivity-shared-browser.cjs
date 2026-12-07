/* Local files + synthetic PCP fixtures; every external request is intercepted. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {chromium}=require('C:/Users/vchaves/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const root=path.resolve(__dirname,'..'),parent=path.dirname(root),pcp=path.join(parent,'BI-PCP');
const output=path.join(root,'outputs/produtividade-compartilhada-20261207');fs.mkdirSync(output,{recursive:true});
const fixture=JSON.parse(fs.readFileSync(path.join(pcp,'tools/fixtures/produtividade-novembro-2026.json'),'utf8'));
const provider=fs.readFileSync(path.join(pcp,'tools/test_pcp_productivity_browser.py'),'utf8').split("SCRIPT = r'''")[1].split("'''",1)[0].replace('__FIXTURE__',JSON.stringify(fixture));
const mock={addEventListener(){}};mock.window=mock;vm.createContext(mock);vm.runInContext(provider,mock);
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  const context=await browser.newContext({viewport:{width:1440,height:1000}}),errors=[],calls=[];let denied=false;
  await context.addInitScript(()=>sessionStorage.setItem('granjabi_auth_token','synthetic-shared-test'));
  await context.route('**/*',async route=>{
   const url=new URL(route.request().url());
   if(url.hostname.endsWith('workers.dev')){
    calls.push({path:url.pathname,headers:route.request().headers()});
    assert.equal(route.request().headers().authorization,'Bearer synthetic-shared-test');
    if(denied)return route.fulfill({status:403,contentType:'application/json',body:'{"detail":"Teste: acesso negado"}'});
    const params=Object.fromEntries(url.searchParams);for(const key of ['pagina','tamanho'])if(params[key])params[key]=Number(params[key]);
    const result=await mock.apiGet(url.pathname,params);
    if(url.pathname==='/api/pcp/comparativo/eficiencia-abate')result.resumo_semanal=[];
    return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(result)});
   }
   if(url.hostname!=='bi.test')return route.fulfill({status:404,body:''});
   const file=path.resolve(parent,'.'+decodeURIComponent(url.pathname));
   assert.ok(file.startsWith(parent+path.sep));
   try{return route.fulfill({status:200,contentType:file.endsWith('.html')?'text/html':file.endsWith('.js')?'application/javascript':file.endsWith('.css')?'text/css':'application/octet-stream',body:fs.readFileSync(file)});}
   catch{return route.fulfill({status:404,body:''});}
  });
  const page=await context.newPage();await page.clock.setFixedTime(new Date('2026-11-04T12:00:00-03:00'));page.on('pageerror',error=>errors.push(error.message));
  await page.goto('http://bi.test/bi-zootecnico/calendario-produtividade.html');
  await page.locator('#productivityFrame').waitFor({state:'visible'});
  const frame=page.frameLocator('#productivityFrame');
  await frame.locator('button[data-cg-day]').first().waitFor({timeout:8000}).catch(async error=>{console.log('DEBUG',await frame.locator('body').innerText(),errors,calls.slice(0,8));throw error;});
  assert.equal(await frame.locator('body').getAttribute('data-productivity-only'),'true');
  assert.equal(await frame.locator('#cgTipoIndicador').isVisible(),false);
  assert.equal(await frame.locator('.side-nav-root').count(),0);
  assert.equal(await page.locator('.side-nav-root').count(),1);
  assert.equal(await frame.locator('#cgDiario').isVisible(),false);
  assert.equal(await frame.locator('#cgMensal').isVisible(),false);
  assert.ok(await frame.locator('#cgProdutividade').isVisible());
  assert.equal(await frame.locator('#cgGrupo').evaluate(el=>el.closest('label').hidden),true);
  assert.ok(await frame.locator('.cg-filters').evaluate(el=>el.classList.contains('cg-productivity-filters')));
  const filterBounds=await frame.locator('.cg-filters').boundingBox();
  assert.ok(filterBounds.height<=90,'Desktop filters should occupy one compact row');
  const selectBounds=await frame.locator('#cgUnidadeMulti .checkbox-multiselect-trigger').boundingBox();
  const weekBounds=await frame.locator('.cg-production-week-filter').boundingBox();
  assert.ok(Math.abs((selectBounds.y+selectBounds.height/2)-(weekBounds.y+weekBounds.height/2))<=3,'Week checkbox aligned with controls');
  await frame.locator('[data-cg-month-period]').first().waitFor();
  await frame.locator('[data-cg-day="2026-11-02"]').click();
  assert.ok(await frame.locator('.cg-production-detail').isVisible());
  assert.equal(await frame.locator('#cgDiario').isVisible(),false);
  await frame.locator('[data-cg-efficiency]').first().click();
  await frame.locator('[data-productivity-return]').waitFor();
  await frame.locator('[data-productivity-return]').click();
  await frame.locator('#cgProdutividade').waitFor({state:'visible'});
  await frame.locator('#cgUnidade').evaluate(el=>{el.value='111';el.dispatchEvent(new Event('change',{bubbles:true}));});
  await frame.locator('#cgProdutividade').getByText('Novembro de 2026 - Real Alimentos',{exact:true}).waitFor();
  await frame.locator('#cgUnidade').evaluate(el=>{el.value='10';el.dispatchEvent(new Event('change',{bubbles:true}));});
  await frame.locator('#cgProdutividade').getByText('Novembro de 2026 - Ave Nova',{exact:true}).waitFor();
  for(const width of [1440,768,390]){
   await page.setViewportSize({width,height:1000});await page.waitForTimeout(150);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   assert.ok(await frame.locator('html').evaluate(el=>el.scrollWidth<=innerWidth+1),'Embedded page overflow at '+width);
   const themeButton=await frame.locator('[data-theme-toggle]').boundingBox();
   assert.ok(themeButton.x+themeButton.width<=width+1,'Theme button clipped at '+width);
   for(const theme of ['light','dark']){
    await frame.locator('html').evaluate((el,value)=>el.dataset.theme=value,theme);
    await page.screenshot({path:path.join(output,`shared-${width}-${theme}.png`)});
   }
  }
  const source=await page.locator('#productivityFrame').getAttribute('src');
  assert.ok(source.includes('/BI-PCP/index.html?'));assert.ok(!source.includes('token'));
  // Normal PCP retains both tabs and its original default.
  await page.setViewportSize({width:1440,height:1000});
  await page.goto('http://bi.test/BI-PCP/index.html?relatorio=g8');
  await page.locator('#cgDiario table').waitFor();
  assert.equal(await page.locator('#cgTipoIndicador').isVisible(),true);
  assert.equal(await page.locator('#cgProdutividade').isVisible(),false);
  await page.locator('input[name="cgTipoIndicador"][value="produtividade"]').evaluate(el=>el.click());
  await page.locator('#cgProdutividade').waitFor({state:'visible'});
  await page.locator('input[name="cgTipoIndicador"][value="rendimento"]').evaluate(el=>el.click());
  await page.locator('#cgDiario').waitFor({state:'visible'});
  // The shared entry must retain API permission failures, never bypass them.
  denied=true;
  await page.goto('http://bi.test/bi-zootecnico/calendario-produtividade.html');
  await page.locator('#productivityFrame').waitFor({state:'visible'});
  await page.frameLocator('#productivityFrame').locator('#mensagemErro').waitFor({state:'visible'});
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({result:'PASS',canonicalPCP:true,onlyProductivity:true,dayDetail:true,monthly:true,viewports:[1440,768,390],themes:2,normalPCPPreserved:true,authenticatedRequests:calls.length,deniedAccessPreserved:true,errors}));
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});


