/* OSANTIX · Deep-link к сообщению #msg-<id> с подсветкой
   Фича-модуль (блок патча). */
/* OSANTIX deep-link to message + flash (beta-0.2) */
(function(){
  window.osxJumpToMsg=function(id){
    if(!id) return false;
    var el=document.querySelector('#messagesContainer .message[data-mid="'+id+'"]');
    if(!el) return false;
    try{ el.scrollIntoView({behavior:'smooth',block:'center'}); }catch(_){ el.scrollIntoView(); }
    el.classList.remove('osx-msg-flash'); void el.offsetWidth; el.classList.add('osx-msg-flash');
    setTimeout(function(){ el.classList.remove('osx-msg-flash'); }, 1600);
    return true;
  };
  function fromHash(){
    var h=location.hash||'';
    if(h.indexOf('#msg-')===0){ var id=h.slice(5); var tries=0;
      var iv=setInterval(function(){ tries++; if(window.osxJumpToMsg(id)||tries>20) clearInterval(iv); }, 300); }
  }
  window.addEventListener('hashchange', fromHash);
  setTimeout(fromHash, 1200);
})();
