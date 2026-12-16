/* OSANTIX · Ленивая загрузка изображений
   Фича-модуль (блок патча). */
/* OSANTIX: ленивая загрузка изображений для производительности */
(function(){
  function tag(im){ if(im && !im.getAttribute('loading')){ im.setAttribute('loading','lazy'); im.setAttribute('decoding','async'); } }
  function lazify(root){ try{ (root||document).querySelectorAll('img:not([loading])').forEach(tag); }catch(_){} }
  function init(){
    lazify(document);
    try{
      new MutationObserver(function(muts){
        for(var i=0;i<muts.length;i++){ var ns=muts[i].addedNodes; if(!ns) continue; for(var j=0;j<ns.length;j++){ var n=ns[j]; if(n.nodeType!==1) continue; if(n.tagName==='IMG') tag(n); else lazify(n); } }
      }).observe(document.body, { childList:true, subtree:true });
    }catch(_){}
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
