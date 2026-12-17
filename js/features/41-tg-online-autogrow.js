/* OSANTIX · Авто-рост ввода, Ctrl+Shift+D
   Фича-модуль (блок патча). */
(function(){
  function $(id){ return document.getElementById(id); }
  // Зелёная точка у аватарки в шапке убрана: присутствие показывают
  // значок устройства (📱/💻) через osxDevBadge, как в списке чатов.
  function tickPresence(){
    var w=$('chatHeaderAvatarWrapper'); if(!w) return;
    if(w.classList.contains('tg-online')) w.classList.remove('tg-online');
  }
  // Авто-рост поля ввода (мягко, не ломая существующее)
  function autoGrow(){
    var t=$('messageInput'); if(!t || t.__tgGrow) return; t.__tgGrow=true;
    function fit(){ t.style.height='auto'; t.style.height=Math.min(t.scrollHeight,130)+'px'; }
    t.addEventListener('input', fit);
  }
  // Горячая клавиша: Ctrl+Shift+D — переключить тему
  document.addEventListener('keydown', function(e){
    if((e.ctrlKey||e.metaKey)&&e.shiftKey&&(e.key==='d'||e.key==='D')){
      e.preventDefault();
      var cur=document.documentElement.getAttribute('data-theme'); var t=(cur==='light')?'dark':'light';
      try{ if(typeof window.setTheme==='function') window.setTheme(t); else document.documentElement.setAttribute('data-theme',t); }catch(err){}
    }
  });
  setInterval(function(){ tickPresence(); autoGrow(); }, 700);
  document.addEventListener('DOMContentLoaded', function(){ tickPresence(); autoGrow(); });
})();
