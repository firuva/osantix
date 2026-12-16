/* OSANTIX · Home/End — прокрутка чата
   Фича-модуль (блок патча). */
/* OSANTIX: Home/End — переход к началу/концу текущего чата */
(function(){
  function init(){
    document.addEventListener('keydown', function(e){
      if(e.ctrlKey||e.metaKey||e.altKey) return;
      if(e.key!=='Home' && e.key!=='End') return;
      var mc=document.getElementById('messagesContainer'); if(!mc||mc.offsetParent===null) return;
      var a=document.activeElement;
      if(a){ var tag=(a.tagName||'').toLowerCase(); if(tag==='input'||tag==='textarea'||a.isContentEditable) return; }
      e.preventDefault();
      try{ mc.scrollTo({ top: e.key==='Home'?0:mc.scrollHeight, behavior:'smooth' }); }catch(_){ mc.scrollTop=e.key==='Home'?0:mc.scrollHeight; }
    });
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
