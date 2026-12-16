/* OSANTIX · Инициалы на аватарах отправителей
   Фича-модуль (блок патча). */
/* OSANTIX: инициал-аватары у имён отправителей (Discord-стиль) */
(function(){
  function colorFor(s){ var h=0; for(var i=0;i<s.length;i++){ h=(h*31 + s.charCodeAt(i))>>>0; } return 'hsl('+(h%360)+',52%,52%)'; }
  function deco(info){ try{ if(!info || info.getAttribute('data-osx-av')) return; var name=(info.textContent||'').trim(); if(!name) return; info.setAttribute('data-osx-av', name.charAt(0).toUpperCase()); info.style.setProperty('--osx-avc', colorFor(name)); }catch(_){} }
  function scan(root){ try{ (root||document).querySelectorAll('.message-info:not([data-osx-av])').forEach(deco); }catch(_){} }
  function init(){
    scan(document);
    try{
      new MutationObserver(function(muts){
        for(var i=0;i<muts.length;i++){ var ns=muts[i].addedNodes; if(!ns) continue; for(var j=0;j<ns.length;j++){ var n=ns[j]; if(n.nodeType!==1) continue; if(n.classList && n.classList.contains('message-info')) deco(n); else scan(n); } }
      }).observe(document.body,{childList:true,subtree:true});
    }catch(_){}
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init); else init();
})();
