/* OSANTIX · Меню «Ещё» в шапке чата
   Фича-модуль (блок патча). */
(function(){
  'use strict';
  // Telegram-style "Ещё" overflow menu for the chat header: declutters
  // secondary actions (export / wallpaper / clear) into one dropdown.
  function init(){
    var header=document.querySelector('.chat-header');
    if(!header) return false;
    var closeBtn=document.getElementById('closeChatBtn');
    if(!closeBtn) return false;
    if(document.getElementById('osxMoreBtn')) return true;

    var more=document.createElement('button');
    more.id='osxMoreBtn'; more.className='close-chat-btn'; more.title='Ещё'; more.setAttribute('aria-label','Ещё');
    more.innerHTML='<i class="fas fa-ellipsis-v"></i>';
    header.insertBefore(more, closeBtn);

    var items=[
      ['Поиск по сообщениям','fa-search','chatSearchBtn',false],
      ['Экспорт переписки','fa-download','exportChatBtn',false],
      ['Фон чата','fa-image','osxWallBtn',false],
      ['Очистить историю','fa-trash','clearChatBtn',true]
    ];
    var menu=document.createElement('div');
    menu.id='osxMoreMenu'; menu.className='osx-more-menu';
    items.forEach(function(it){
      var el=document.createElement('button');
      el.className='osx-more-item'+(it[3]?' danger':'');
      el.innerHTML='<i class="fas '+it[1]+'"></i> '+it[0];
      el.addEventListener('click', function(e){ e.stopPropagation(); closeMenu(); var src=document.getElementById(it[2]); if(src) src.click(); });
      menu.appendChild(el);
    });
    document.body.appendChild(menu);

    function closeMenu(){ menu.classList.remove('show'); }
    function openMenu(){
      var r=more.getBoundingClientRect();
      menu.style.top=(r.bottom+6)+'px';
      menu.style.right=Math.max(8,(window.innerWidth-r.right))+'px';
      menu.classList.add('show');
    }
    more.addEventListener('click', function(e){ e.stopPropagation(); if(menu.classList.contains('show')) closeMenu(); else openMenu(); });
    document.addEventListener('click', function(e){ if(menu.classList.contains('show') && !menu.contains(e.target) && e.target!==more && !more.contains(e.target)) closeMenu(); });
    document.addEventListener('keydown', function(e){ if(e.key==='Escape') closeMenu(); });

    // hide the secondary buttons now living inside the menu
    // (в шапке личного чата остаются только аудио/видео звонки и «⋮»)
    ['exportChatBtn','osxWallBtn','clearChatBtn','chatSearchBtn'].forEach(function(id){ var b=document.getElementById(id); if(b) b.style.display='none'; });
    return true;
  }
  var tries=0;
  var iv=setInterval(function(){ tries++; if(init()||tries>40) clearInterval(iv); }, 250);
  if(document.readyState!=='loading') init(); else document.addEventListener('DOMContentLoaded', init);
}());
