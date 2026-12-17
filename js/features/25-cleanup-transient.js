/* OSANTIX · Очистка временных поповеров при смене чата
   Фича-модуль (блок патча). */
(function(){
  'use strict';
  function cleanupTransient(){
    try {
      var fb=document.querySelector('.osx-find-bar'); if(fb) fb.remove();
      var box=document.getElementById('messagesContainer');
      if(box){ box.querySelectorAll('mark.osx-find-hit').forEach(function(m){ var t=document.createTextNode(m.textContent); if(m.parentNode) m.parentNode.replaceChild(t,m); }); box.normalize(); }
      var kv=document.querySelector('.osx-keys-ov'); if(kv) kv.remove();
      var cm=document.querySelector('.osx-ctx-menu'); if(cm) cm.remove();
      var cc=document.getElementById('osxCharCount'); if(cc) cc.remove();
    } catch(_){ }
  }
  window.osxCleanupTransient=cleanupTransient;
  document.addEventListener('click', function(e){
    var ci=e.target && e.target.closest && e.target.closest('.chat-item[data-chat-id]');
    // клик по троеточию строки не должен стирать только что открытое меню
    if(ci && !(e.target.closest && e.target.closest('.chat-more-btn'))) setTimeout(cleanupTransient, 0);
  }, true);
  function wrap(){
    ['openChat','openGroup'].forEach(function(fn){
      var cur=window[fn];
      if(typeof cur==='function' && !cur.__osxClean){
        var orig=cur;
        var w=function(){ try{ cleanupTransient(); }catch(_){ } return orig.apply(this, arguments); };
        w.__osxClean=true;
        try{ window[fn]=w; }catch(_){ }
      }
    });
  }
  wrap();
  var t=0, iv=setInterval(function(){ t++; wrap(); if(t>40) clearInterval(iv); }, 700);
})();
