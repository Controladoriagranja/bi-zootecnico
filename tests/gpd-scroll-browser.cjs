const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('C:/Users/vchaves/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const root=path.resolve(process.env.BI_FRONTEND_ROOT||path.join(__dirname,'..'));
const phases=[['07','0–7 dias'],['14','7–14 dias'],['21','14–21 dias'],['28','21–28 dias'],['35','28–35 dias'],['35_abate','35 dias–abate']].map(([id,nome])=>({id,nome}));
function payload(unit,empty=false,scroll=false){
 const dates=scroll?Array.from({length:72},(_,i)=>new Date(Date.UTC(2021, i, 1)).toISOString().slice(0,10)):['2025-12-31','2026-01-01','2026-01-02','2026-02-01'];
 const periods=empty?[]:dates.map((date,j)=>({inicio:date,semana:1+j,ano_semana:2026,lotes:j===2?3:1,
 fases:Object.fromEntries(phases.map((p,i)=>{const n=i===5?0:j===2?3:1;const v=scroll?(j===0?10000:20+j%5):10+j*10;return [p.id,{valor:n?v:null,lotes:n,numerador:n*v,denominador:n,excluidos:n?0:1,motivos_exclusao:n?{}:{peso_ausente:1}}]}))}));
 return {rules_version:'gpd-dinamica-2026-10-23-v1',cards:{lotes:empty?0:6},groups:[],fases:phases,agrupamento:unit,periodos:periods,
 totais:Object.fromEntries(phases.map(p=>[p.id,{valor:p.id==='35_abate'?null:160/6,lotes:p.id==='35_abate'?0:6}])),atualizado_em:'2026-10-19 10:00:00'};
}
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1365,height:1000}}),errors=[],queries=[];
  let scenario='normal';page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>sessionStorage.setItem('granjabi_auth_token','synthetic-token'));
  await page.route('**/*',async route=>{
   const u=new URL(route.request().url());
   if(u.hostname.endsWith('workers.dev')){
    queries.push({path:u.pathname,params:Object.fromEntries(u.searchParams)});
    if(scenario==='failure'&&u.pathname.endsWith('/resumo'))return route.fulfill({status:503,body:'{}'});
    const body=u.pathname.endsWith('/filtros')?{ano:['2026','2025'],mes:[9,10],status_acerto:['Fechado'],tipo_granja:['Integrada'],modelo:['Modelo'],produtor:['Produtor teste'],galpao:['A'],tecnico:['Tecnico'],tipo_linhagem:['pura'],linhagem:['COBB']}:payload(u.searchParams.get('agrupamento')||'semana',scenario==='empty',scenario==='scroll');
    return route.fulfill({contentType:'application/json',body:JSON.stringify(body)});
   }
   try{
    const file=path.resolve(root,decodeURIComponent(u.pathname).replace(/^\//,''));
    assert(file.startsWith(root+path.sep));const body=await fs.readFile(file);const ext=path.extname(file);
    return route.fulfill({body,contentType:ext==='.html'?'text/html':ext==='.js'?'application/javascript':ext==='.css'?'text/css':undefined});
   }catch{return route.fulfill({status:404,body:''});}
  });
  await page.goto('http://bi.test/gpd-por-fase.html');
  await page.waitForFunction(()=>document.querySelectorAll('#phaseBody tr').length===6);
  assert.equal(await page.locator('#phaseFilters .checkbox-multiselect').count(),10);
  assert.equal(await page.locator('h1').innerText(),'GPD por Fase');
  assert.equal(await page.locator('#phaseUpdated').innerText(),'19/10/2026 10:00');
  const getChart=()=>page.evaluate(()=>echarts.getInstanceByDom(document.querySelector('#phaseChart')).getOption());
  assert.equal(await page.locator('#phaseCoverage').count(),0);
  assert.equal((await getChart()).dataZoom?.length||0,0);
  assert.equal(await page.locator('[data-phase-unit]').count(),4);
  await page.locator('[data-phase-unit="mes"]').click();
  await page.waitForFunction(()=>document.querySelector('#phaseContext').textContent.startsWith('M\u00eas'));
  let option=await getChart();
  assert.deepEqual(option.xAxis[0].data,['12/2025','01/2026','02/2026']);
  assert.equal(option.series[0].data[1],27.5); // (20*1+30*3)/4, not (20+30)/2.
  assert.equal(option.series[5].data[1],null);
  assert((await page.locator('#phaseBody td').nth(1).getAttribute('title')).includes('4 de 4'));
  assert.equal(queries.filter(q=>q.path.endsWith('/resumo')).at(-1).params.agrupamento,'dia');
  await page.locator('[data-phase-unit="ano"]').click();
  await page.waitForFunction(()=>document.querySelector('#phaseContext').textContent.startsWith('Ano'));
  option=await getChart();assert.deepEqual(option.xAxis[0].data,['2025','2026']);assert.equal(option.series[0].data[1],30);
  scenario='scroll';await page.reload();
  await page.waitForFunction(()=>document.querySelectorAll('#phaseBody tr').length===6);
  let current=await getChart();assert.equal(current.dataZoom[0].endValue-current.dataZoom[0].startValue,7);
  const bar=page.locator('#phaseChart .chart-native-scroll');await bar.waitFor({state:'visible'});
  const requestCount=queries.length;
  assert.equal(current.yAxis[0].minInterval,1);assert.equal(await page.evaluate(()=>echarts.getInstanceByDom(document.querySelector('#phaseChart')).getOption().yAxis[0].axisLabel.formatter(1234)),'1.234');
  assert.equal(current.series[0].label.fontSize,11);assert(current.series[0].label.backgroundColor);assert.equal(current.series[0].labelLayout.hideOverlap,true);
  const extent=()=>page.evaluate(()=>echarts.getInstanceByDom(document.querySelector('#phaseChart')).getModel().getComponent('yAxis').axis.scale.getExtent());
  assert((await extent())[1]<100,'off-screen outlier must not flatten current values');
  await bar.evaluate(el=>{el.scrollLeft=0;el.dispatchEvent(new Event('scroll'));});
  await page.waitForFunction(()=>echarts.getInstanceByDom(document.querySelector('#phaseChart')).getOption().dataZoom[0].startValue===0);
  assert((await extent())[1]>9000,'scale follows visible outlier');assert.equal(queries.length,requestCount,'scroll must not fetch');
  for(const [unit,size] of [['dia',7],['mes',12],['ano',4],['semana',8]]){
    await page.locator(`[data-phase-unit="${unit}"]`).click();
    await page.waitForFunction(u=>document.querySelector('#phaseContext').textContent.startsWith({dia:'Dia',mes:'M\u00eas',ano:'Ano',semana:'Semana'}[u]),unit);
    const o=await getChart();assert.equal(o.dataZoom[0].endValue-o.dataZoom[0].startValue,size-1);
  }
  for(const width of [1440,900,768,390,320]){
    await page.setViewportSize({width,height:900});await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const layout=await page.evaluate(()=>{const el=document.querySelector('#phaseFilters');const fields=[...el.children];return {wrap:getComputedStyle(el).flexWrap,tops:fields.map(f=>f.getBoundingClientRect().top),overflow:document.documentElement.scrollWidth>innerWidth+1}});
    if(layout.overflow)console.log(await page.evaluate(()=>[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1).slice(0,12).map(e=>[e.tagName,e.id,e.className,e.getBoundingClientRect().right])));assert.equal(layout.wrap,'nowrap');assert(layout.tops.every(t=>Math.abs(t-layout.tops[0])<1));assert.equal(layout.overflow,false,`overflow at ${width}`);
  }
  await page.locator('[data-theme-toggle]').click();assert.equal((await getChart()).dataZoom[0].endValue-(await getChart()).dataZoom[0].startValue,7);
  await page.setViewportSize({width:1440,height:1000});
  scenario='failure';await page.locator('#phaseClear').click();await page.locator('#phaseError').waitFor({state:'visible'});assert.equal(await page.locator('#phaseBody tr').count(),0);
  scenario='empty';await page.locator('#phaseClear').click();await page.waitForFunction(()=>document.querySelector('#phaseContext').textContent.includes('0 lotes'));
  assert.deepEqual(errors,[]);console.log('PASS: native scroll, 8 weeks / 7 days / 12 months / 4 years, visible Y-scale, no fetch on scroll, simple means, nulls, themes, responsive widths, error and empty');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
