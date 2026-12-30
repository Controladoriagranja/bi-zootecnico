// Nova modificação de 23/10/2026: base dinâmica e média simples.
(() => {

  const A=ApiScreen,E=A.element,H=A.escape,N=A.number;

  const dimensions=[['ano','Ano'],['mes','Mês'],['status_acerto','Status Acerto'],['tipo_granja','Tipo de Granja'],['modelo','Modelo'],['produtor','Produtor'],['galpao','Galpão'],['tecnico','Técnico'],['tipo_linhagem','Tipo de Linhagem'],['linhagem','Linhagem']];

  E('phaseFilters').innerHTML=dimensions.map(([key,label])=>`<div class="filter-field"><span>${label}</span><div class="checkbox-multiselect" id="phase-filter-${key}"></div></div>`).join('');

  let unit='semana',data=null,chart=null,drawnData=null;

  const unitNames={dia:'Dia',semana:'Semana',mes:'Mês',ano:'Ano'};
  const label=p=>unit==='ano'?p.inicio.slice(0,4):unit==='mes'?`${p.inicio.slice(5,7)}/${p.inicio.slice(0,4)}`:unit==='dia'?p.inicio.split('-').reverse().join('/'):`Sem. ${p.semana}/${p.ano_semana} · ${p.inicio.split('-').reverse().join('/')}`;

  // Soma das bases diarias: mesma media simples por lote valido, nunca media de medias.
  function groupDaily(result,period){
    if(period!=='mes'&&period!=='ano')return result;
    const buckets=new Map();
    for(const day of result.periodos){
      const key=day.inicio.slice(0,period==='ano'?4:7);
      if(!buckets.has(key))buckets.set(key,{inicio:key+(period==='ano'?'-01-01':'-01'),lotes:0,fases:{}});
      const bucket=buckets.get(key);bucket.lotes+=day.lotes;
      for(const phase of result.fases){
        const value=day.fases[phase.id];
        const target=bucket.fases[phase.id]??={numerador:0,denominador:0,lotes:0,excluidos:0,motivos_exclusao:{}};
        target.numerador+=Number(value.numerador??(value.valor==null?0:value.valor*value.lotes));
        target.denominador+=Number(value.denominador??(value.valor==null?0:value.lotes));
        target.lotes+=value.lotes;target.excluidos+=value.excluidos??0;
        for(const [reason,count] of Object.entries(value.motivos_exclusao||{}))target.motivos_exclusao[reason]=(target.motivos_exclusao[reason]||0)+count;
      }
    }
    const periods=[...buckets.values()].sort((a,b)=>a.inicio.localeCompare(b.inicio));
    for(const bucket of periods)for(const value of Object.values(bucket.fases))value.valor=value.denominador?value.numerador/value.denominador:null;
    return {...result,agrupamento:period,periodos:periods};
  }

  function draw(){

    if(!data||!chart)return;

    const css=getComputedStyle(document.documentElement),c=name=>css.getPropertyValue(name).trim();

    const colors=Array.from({length:6},(_,i)=>c('--phase-'+i));

    const previous=drawnData===data?chart.getOption():{};



    const count=data.periodos.length,narrow=E('phaseChart').clientWidth<600;
    const visible={dia:7,semana:8,mes:12,ano:4}[unit];
    const oldZoom=previous.dataZoom?.[0];
    const start=oldZoom?.startValue??Math.max(0,count-visible);
    const end=oldZoom?.endValue??Math.max(0,count-1);
    const zoom=count>visible?[
      {type:'slider',show:false,xAxisIndex:0,filterMode:'filter',startValue:start,endValue:end,zoomLock:true},
      {type:'inside',xAxisIndex:0,filterMode:'filter',startValue:start,endValue:end,zoomLock:true,zoomOnMouseWheel:false,moveOnMouseWheel:false,moveOnMouseMove:true}
    ]:[];

    chart.setOption({animationDuration:250,color:colors,textStyle:{fontFamily:getComputedStyle(document.body).fontFamily},

      tooltip:{trigger:'axis',confine:true,renderMode:'richText',backgroundColor:c('--card'),borderColor:c('--border'),textStyle:{color:c('--foreground')}},

      legend:{type:'scroll',top:0,selected:previous.legend?.[0]?.selected||{},textStyle:{color:c('--foreground'),fontSize:11}},

      grid:{left:64,right:48,top:58,bottom:70},

      xAxis:{type:'category',data:data.periodos.map(p=>unit!=='semana'?label(p):`S${p.semana} · ${p.inicio.slice(8,10)}/${p.inicio.slice(5,7)}`),boundaryGap:false,axisLine:{lineStyle:{color:c('--border')}},axisLabel:{color:c('--muted-foreground'),fontSize:10,rotate:narrow?35:0,hideOverlap:true}},

      yAxis:{type:'value',scale:true,boundaryGap:['12%','18%'],splitNumber:5,minInterval:1,name:'g/dia',nameTextStyle:{color:c('--muted-foreground')},axisLabel:{color:c('--muted-foreground'),formatter:value=>N(value,0),hideOverlap:true},splitLine:{lineStyle:{color:c('--border'),opacity:.6}}},

      dataZoom:zoom,


      series:data.fases.map((phase,i)=>({id:phase.id,name:phase.nome,type:'line',connectNulls:false,smooth:false,symbol:['circle','rect','triangle','diamond','roundRect','pin'][i],symbolSize:9,

        lineStyle:{width:3,color:colors[i]},itemStyle:{color:colors[i]},

        data:data.periodos.map(p=>p.fases[phase.id].valor),

        tooltip:{valueFormatter:value=>value==null?'Sem dados':N(value,2)+' g/dia'},

        label:{show:Math.min(count,visible)<=12&&!narrow,position:i%2?'bottom':'top',distance:8,fontSize:11,fontWeight:600,color:c('--foreground'),backgroundColor:c('--card'),borderRadius:4,padding:[2,4],formatter:p=>p.value==null?'':N(p.value,2)},labelLayout:{hideOverlap:true}})),

      graphic:count?[]:[{type:'text',left:'center',top:'middle',style:{text:'Nenhum lote para os filtros selecionados.',fill:c('--muted-foreground'),fontSize:13}}]

    },true);

    ChartNativeScroll.attach(chart);
    drawnData=data;

  }

  function clear(){data=null;chart?.clear();E('phaseHead').innerHTML='';E('phaseBody').innerHTML='';E('phaseContext').textContent='Consultando…';exibirAtualizacaoDados(E('phaseUpdated'),null);}

  const screen=A.connect({bi:'gpd-fases',fields:dimensions.map(([key])=>['phase-filter-'+key,key]),errorId:'phaseError',clearId:'phaseClear',context:()=>({agrupamento:unit==='mes'||unit==='ano'?'dia':unit}),clear,

    render:result=>{

      if(result.rules_version!=='gpd-dinamica-2026-10-23-v1'||!Array.isArray(result.periodos)||!Array.isArray(result.fases))throw new Error('Atualize o backend para consultar GPD por Fase.');

      result=groupDaily(result,unit);data=result;

      exibirAtualizacaoDados(E('phaseUpdated'),result);

      E('phaseContext').textContent=`${unitNames[unit]} do abate · ${N(result.cards.lotes)} lotes · Base dinâmica · Média simples`;

      E('phaseHead').innerHTML='<tr><th>Indicador (g/dia)</th>'+result.periodos.map(p=>`<th class="num">${H(label(p))}</th>`).join('')+'<th class="num">Total consolidado</th></tr>';

      const cell=(v,total)=>`<td class="num" data-sort-value="${v.valor??''}" title="${H(`${v.lotes} de ${total} lotes válidos; ${v.excluidos??0} excluídos. ${Object.entries(v.motivos_exclusao||{}).map(([key,count])=>`${key.replaceAll('_',' ')}: ${count}`).join('; ')}`)}">${N(v.valor,2)}<small>${N(v.lotes)} de ${N(total)} lotes</small></td>`;

      E('phaseBody').innerHTML=result.fases.map((f,i)=>`<tr><th><span class="phase-swatch" style="background:var(--phase-${i})"></span>${H(f.nome)}</th>${result.periodos.map(p=>cell(p.fases[f.id],p.lotes)).join('')}${cell(result.totais[f.id],result.cards.lotes)}</tr>`).join('');


      if(!chart)chart=echarts.init(E('phaseChart'),null,{renderer:'svg'});

      draw();

    }});

  document.querySelectorAll('[data-phase-unit]').forEach(button=>button.addEventListener('click',()=>{

    if(unit===button.dataset.phaseUnit)return;

    unit=button.dataset.phaseUnit;

    document.querySelectorAll('[data-phase-unit]').forEach(b=>{b.classList.toggle('active',b===button);b.setAttribute('aria-checked',String(b===button));});screen.refresh();

  }));

  new ResizeObserver(()=>{chart?.resize();draw();}).observe(E('phaseChart'));

  document.addEventListener('dashboard:theme-changed',draw);

})();
