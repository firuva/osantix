/* OSANTIX · Навигация из поиска, Ctrl+F, Alt+стрелки
   Фича-модуль (блок патча). */
(function(){
  function chatItems(){ return Array.prototype.filter.call(document.querySelectorAll('#chatsList .chat-item'), function(el){ return el.offsetParent!==null; }); }

  document.addEventListener('keydown', function(e){
    // Enter в поле поиска — открыть первый найденный чат
    var s=document.getElementById('tgSearch');
    if(e.key==='Enter' && s && document.activeElement===s){ var items=chatItems(); if(items[0]){ items[0].click(); s.blur(); } return; }
    // Ctrl/Cmd+F — поиск по сообщениям текущего чата
    if((e.ctrlKey||e.metaKey)&&(e.key==='f'||e.key==='F')){ var b=document.getElementById('chatSearchBtn'); if(b && b.offsetParent!==null){ e.preventDefault(); b.click(); } return; }
    // Alt+↑/↓ — переключение чатов
    if(e.altKey && (e.key==='ArrowDown' || e.key==='ArrowUp')){
      var list=chatItems(); if(!list.length) return;
      var cur=document.querySelector('#chatsList .chat-item.active');
      var idx=list.indexOf(cur);
      var next = e.key==='ArrowDown' ? idx+1 : idx-1;
      if(next<0) next=0; if(next>=list.length) next=list.length-1;
      if(list[next]){ e.preventDefault(); list[next].click(); }
    }
  });
})();
