/* OSANTIX · Группировка подряд идущих сообщений
   Фича-модуль (блок патча). */
(function(){
  'use strict';
  // Telegram/Discord-style grouping of consecutive messages from the same sender.
  var mc=null, raf=0;
  function regroup(){
    if(!mc) return;
    var kids=mc.children, prevFrom=null, prevMsg=null, prevOwn=null;
    for(var i=0;i<kids.length;i++){
      var el=kids[i];
      if(!el || !el.classList) continue;
      if(el.classList.contains('date-sep')){ prevFrom=null; prevMsg=null; prevOwn=null; continue; }
      if(!el.classList.contains('message')) continue;
      el.classList.remove('osx-grp-cont','osx-grp-first','osx-grp-has-next');
      var from=el.dataset.from||'';
      var own=el.classList.contains('own');
      var cont = !!prevMsg && !!from && from===prevFrom && own===prevOwn;
      if(cont){ el.classList.add('osx-grp-cont'); prevMsg.classList.add('osx-grp-has-next'); }
      else { el.classList.add('osx-grp-first'); }
      prevFrom=from; prevMsg=el; prevOwn=own;
    }
  }
  function schedule(){ if(raf) cancelAnimationFrame(raf); raf=requestAnimationFrame(function(){ raf=0; try{ regroup(); }catch(e){} }); }
  function init(){
    mc=document.getElementById('messagesContainer');
    if(!mc){ setTimeout(init,500); return; }
    try{ var mo=new MutationObserver(schedule); mo.observe(mc,{childList:true}); }catch(e){}
    schedule();
  }
  init();
}());
