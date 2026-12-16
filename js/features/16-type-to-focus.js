/* OSANTIX · Фокус в поле ввода при начале печати
   Фича-модуль (блок патча). */
/* OSANTIX: начни печатать — фокус сразу в поле ввода сообщения */
(function(){
  function init(){
    document.addEventListener('keydown', function(e){
      if(e.ctrlKey||e.metaKey||e.altKey) return;
      if(!e.key || e.key.length!==1) return;
      var mi=document.getElementById('messageInput'); if(!mi) return;
      if(mi.offsetParent===null) return;
      var a=document.activeElement;
      if(a){ var tag=(a.tagName||'').toLowerCase(); if(tag==='input'||tag==='textarea'||a.isContentEditable) return; }
      mi.focus();
    });
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
