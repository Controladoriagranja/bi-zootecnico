/* Decorates existing status text, including same-origin embedded reports.
 * Does not own loading state, timers, requests, authentication or data.
 */
(() => {
  'use strict';
  const cssURL=new URL('../css/loading-rooster.css?v=20261218-2',document.currentScript.src).href;
  const attached=new WeakSet(),frames=new WeakSet();
  const loading=/^(?:aplicando|carregando|consultando|abrindo|preparando|aguarde|atualizando)\b/i;
  const tags=new Set(['P','SPAN','STRONG','DIV','TD','H2','H3','H4','SMALL']);
  function attach(doc){
    if(!doc?.body||attached.has(doc))return;
    attached.add(doc);
    if(doc!==document&&!doc.querySelector('link[data-zoo-loading-css]')){
      const link=doc.createElement('link');link.rel='stylesheet';link.href=cssURL;link.dataset.zooLoadingCss='';doc.head.append(link);
    }
    function refresh(element){
      if(!element?.isConnected||!tags.has(element.tagName))return;
      if(element.closest('script,style,select,button,textarea,pre,code,[contenteditable="true"]'))return;
      const text=element.textContent.trim();
      const direct=[...element.childNodes].some(node=>node.nodeType===3&&loading.test(node.textContent.trim()));
      element.classList.toggle('zoo-loading-mark',text.length<=180&&direct&&loading.test(text));
    }
    function childFrame(frame){
      if(frames.has(frame))return;frames.add(frame);
      const visit=()=>{try{attach(frame.contentDocument);}catch(_){/* Cross-origin reports keep their own presentation. */}};
      frame.addEventListener('load',visit);visit();
    }
    function scan(node){
      if(node.nodeType===3){refresh(node.parentElement);return;}
      if(node.nodeType!==1)return;
      refresh(node);if(node.tagName==='IFRAME')childFrame(node);
      const walker=doc.createTreeWalker(node,NodeFilter.SHOW_TEXT);
      while(walker.nextNode()){const text=walker.currentNode;if(loading.test(text.textContent.trim()))refresh(text.parentElement);}
      node.querySelectorAll('iframe').forEach(childFrame);
    }
    let scheduled=false;const pending=new Set(),changed=new Set();
    function flush(){scheduled=false;for(const element of changed)refresh(element);changed.clear();const nodes=[...pending];pending.clear();for(const node of nodes)scan(node);}
    const observer=new MutationObserver(records=>{
      for(const record of records){changed.add(record.target.nodeType===3?record.target.parentElement:record.target);for(const node of record.addedNodes)pending.add(node);}
      if(!scheduled){scheduled=true;requestAnimationFrame(flush);}
    });
    scan(doc.body);observer.observe(doc.body,{childList:true,characterData:true,subtree:true});
  }
  attach(document);
})();
