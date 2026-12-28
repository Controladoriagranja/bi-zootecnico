"use strict";
window.ApiScreen=window.ApiScreen||{escape:value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))};
window.ZooCondenacoes=(()=>{
 const cache=new Map(),esc=ApiScreen.escape,pct=v=>v==null?'—':Number(v*100).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})+'%';
 if(window.FormulaRegistry)FormulaRegistry.entries.set('pcp.condenacoes',{id:'pcp.condenacoes',title:'% Cond (Tot+Par Quilos)',formula:'SUM(peso condenado total + parcial) / SUM(peso vivo) × 100',description:'Consolidado Ave Nova + Real, por mês e ano, usando os valores oficiais do Comparativo x Cirúrgico Geral do PCP, ponderados pelos respectivos pesos vivos.',columns:['Diário da Indústria: condenação oficial do Cirúrgico Geral','Peso vivo do diário da indústria'],steps:['Selecionar mês e ano.','Somar o peso condenado e o peso vivo das unidades no mesmo período.','Dividir as somas; o acumulado é ponderado pelos pesos, sem média simples dos percentuais.'],rules:['Os filtros de lote e produtor do Zootécnico não se aplicam a este consolidado do PCP.','Sem peso vivo válido, apresentar —.']});
 let modal;
 const open=q=>{modal=modal||PcpCondenacoes.create(apiGet);modal.open({...q,visao:'geral'});};
 function render(container,{years,months,revision}){
  const card=document.createElement('article');card.className='metric-card zoo-cond-card';
  card.innerHTML='<header class="metric-card-header"><div><h2>% Cond (Tot+Par Quilos)</h2><p>Mensal por ano · Fonte oficial PCP</p></div><div class="card-actions"><span data-formula-mount="pcp.condenacoes"></span><button type="button" class="details-button zoo-cond-details">Detalhes →</button></div></header><p class="zoo-cond-state" role="status">Carregando condenações…</p><div class="metric-table-wrapper zoo-cond-table"></div>';
  container.insertBefore(card,container.querySelector('.metric-card-birds'));const monthNumbers=months.map(m=>Number(m.numero));
  card.querySelector('.zoo-cond-details').onclick=()=>open({ano:years.join(','),mes:monthNumbers.join(',')});
  if(!years.length||!months.length){card.querySelector('.zoo-cond-state').textContent='Sem período selecionado.';return;}
  const request=year=>{const key=JSON.stringify([year,monthNumbers,revision]);if(!cache.has(key)){const promise=(async()=>{const controller=new AbortController();let timer;try{return await Promise.race([ZooCondenacoesOficial.load(apiGet,year,monthNumbers,{signal:controller.signal}),new Promise((_,reject)=>{timer=setTimeout(()=>{controller.abort();reject(Error('Tempo limite da consulta'));},60000);})]);}finally{clearTimeout(timer);}})().then(r=>{if(!r.ok)throw Error('Resposta incompleta');return r;}).catch(e=>{cache.delete(key);throw e;});cache.set(key,promise);}return cache.get(key);};
  const results=years.map(()=>({status:'pending'}));
  function paint(){
   if(!card.isConnected)return;const responses=results.map(r=>r.status==='fulfilled'?r.value:null),failed=results.some(r=>r.status==='rejected'),pending=results.filter(r=>r.status==='pending').length;
   const state=card.querySelector('.zoo-cond-state');state.hidden=!failed&&!pending;state.textContent=pending?'Consultando condenações: '+pending+' ano(s) restante(s)…':failed?'Alguns anos estão temporariamente indisponíveis. A consulta será repetida automaticamente.':'';
   const cell=(year,m,value,loading=false)=>loading?'<td>Carregando…</td>':value==null?'<td>—</td>':'<td><button type="button" class="metric-value-link zoo-cond-value" data-year="'+year+'" data-month="'+m+'">'+pct(value)+'</button></td>';
   card.querySelector('.zoo-cond-table').innerHTML='<table class="metric-table metric-table-desktop"><thead><tr><th class="month-cell"><button class="table-sort-button table-sort-button-month zoo-cond-sort" data-column="0">Mês <span class="sort-icon">↑</span></button></th>'+years.map((y,i)=>'<th><button class="table-sort-button zoo-cond-sort" data-column="'+(i+1)+'">'+y+' <span class="sort-icon">↕</span></button></th>').join('')+'</tr></thead><tbody>'+months.map(m=>'<tr><td class="month-cell">'+esc(m.nome||m.label||m.numero)+'</td>'+years.map((year,i)=>cell(year,m.numero,responses[i]?.totais_mensais?.[year+'-'+String(m.numero).padStart(2,'0')]?.percentual,results[i].status==='pending')).join('')+'</tr>').join('')+'<tr class="total-row"><td class="month-cell">Total</td>'+years.map((year,i)=>'<td>'+(results[i].status==='pending'?'Carregando…':pct(responses[i]?.percentual))+'</td>').join('')+'</tr></tbody></table>';
   card.querySelectorAll('.zoo-cond-sort').forEach(button=>button.onclick=()=>{const index=Number(button.dataset.column),direction=button.dataset.direction==='desc'?'asc':'desc';card.querySelectorAll('.zoo-cond-sort').forEach(b=>{b.dataset.direction='';b.querySelector('.sort-icon').textContent='↕';});button.dataset.direction=direction;button.querySelector('.sort-icon').textContent=direction==='desc'?'↓':'↑';const body=card.querySelector('tbody'),total=body.querySelector('.total-row'),rows=[...body.rows].filter(row=>row!==total);rows.sort((a,b)=>{const read=row=>{const cell=row.cells[index];return index?cell.textContent.trim()==='—'?null:Number(cell.textContent.replace('%','').replaceAll('.','').replace(',','.')):Number(cell.parentElement.querySelector('[data-month]')?.dataset.month||months.find(m=>(m.nome||m.label||String(m.numero))===cell.textContent)?.numero);};const x=read(a),y=read(b);return x==null?(y==null?0:1):y==null?-1:(x-y)*(direction==='desc'?-1:1);});body.append(...rows,total);});
   card.querySelectorAll('.zoo-cond-value').forEach(button=>{const month=months.find(m=>String(m.numero)===button.dataset.month);button.title=month?'Abrir detalhamento de '+(month.nome||month.label||month.numero)+'/'+button.dataset.year:'Abrir detalhamento do acumulado/'+button.dataset.year;button.onclick=()=>open({ano:button.dataset.year,mes:button.dataset.month});});
  }
  paint();
  const fetchYear=(year,i)=>request(year).then(value=>{results[i]={status:'fulfilled',value};},reason=>{
   results[i]={status:'rejected',reason};
   // Recupera falhas transitorias sem exigir que o usuario recarregue a tela.
   if(![401,403,422].includes(Number(reason.status))){setTimeout(()=>{if(!card.isConnected)return;results[i]={status:'pending'};paint();fetchYear(year,i);},15000);}
  }).then(paint);
  years.forEach(fetchYear);
 }
 return {render};
})();
