/* One canonical report in BI-PCP. No copied calculations, API routes or credentials.
 * Both GitHub Pages projects share the origin/sessionStorage used by the Portal.
 * For local validation serve both sibling directories from their common parent.
 */
(() => {
  'use strict';
  const frame=document.getElementById('productivityFrame');
  const status=document.getElementById('productivityStatus');
  const text=document.getElementById('productivityStatusText');
  const retry=document.getElementById('productivityRetry');
  const url=new URL('../BI-PCP/index.html',location.href);
  url.search=new URLSearchParams({relatorio:'g8',somente:'produtividade',incorporado:'zootecnico'});
  function fail(message){frame.hidden=true;status.hidden=false;status.setAttribute('role','alert');text.textContent=message;retry.hidden=false;}
  frame.addEventListener('load',()=>{
    try{
      const doc=frame.contentDocument;
      const current=new URL(frame.contentWindow.location.href);
      const returnQuery=new URLSearchParams(current.searchParams.get('retorno')||'');
      const efficiencyDetail=current.pathname===url.pathname&&current.searchParams.get('relatorio')==='g5'
        &&current.searchParams.get('origem')==='produtividade'&&returnQuery.get('somente')==='produtividade'
        &&returnQuery.get('incorporado')==='zootecnico';
      // Preserve the calendar's existing efficiency links, with an explicit way back.
      if(efficiencyDetail){
        const style=doc.createElement('style');
        style.textContent='.side-nav-root{display:none!important}.page-header>div:first-child{margin-left:56px;min-width:0}';doc.head.append(style);
        const back=doc.createElement('button');back.type='button';back.className='button';back.dataset.productivityReturn='';back.textContent='← Voltar ao calendário';
        back.addEventListener('click',()=>{frame.src=url.href;});
        doc.querySelector('.header-toolbar').prepend(back);
        status.hidden=true;frame.hidden=false;return;
      }
      if(doc?.body?.dataset.productivityOnly!=='true'){
        fail('O modo compartilhado ainda não está disponível. Publique também os arquivos preparados no BI-PCP.');return;
      }
      status.hidden=true;frame.hidden=false;
    }catch(_){fail('Não foi possível abrir o calendário compartilhado. Os dois BIs precisam estar publicados na mesma origem.');}
  });
  frame.addEventListener('error',()=>fail('Não foi possível carregar o calendário. Tente novamente.'));
  function load(){status.hidden=false;status.setAttribute('role','status');text.textContent='Carregando calendário compartilhado…';retry.hidden=true;frame.hidden=true;frame.src=url.href;}
  retry.addEventListener('click',load);
  load();
})();
