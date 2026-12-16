/* OSANTIX · Единая кнопка композера: эмодзи/стикеры/быстрые ответы
   Фича-модуль (блок патча). */
(function(){
  'use strict';
  function $(id){ return document.getElementById(id); }
  function closeExcept(keep){
    if(keep!=='emoji'){ var e=$('__composerEmoji'); if(e) e.remove(); }
    if(keep!=='sticker'){ var s=$('osxStickerPop'); if(s) s.remove(); }
    if(keep!=='quick'){ var q=$('osxQuickPop'); if(q) q.classList.remove('show'); }
    if(keep!=='sched'){ var sc=$('osxSchedPop'); if(sc) sc.remove(); }
  }
  window.__osxCloseComposer = function(){ closeExcept(''); };
  var tries=0;
  function build(){
    var row=document.querySelector('.input-row');
    var mi=$('messageInput');
    if(!row||!mi){ if(tries++<50){ setTimeout(build,300); } return; }
    var emoji=$('emojiBtn'), stk=$('osxStickerBtn'), quick=$('osxQuickBtn');
    if((!stk||!quick) && tries++<50){ setTimeout(build,300); return; }
    if($('osxComposeBtn')) return;
    var btn=document.createElement('button');
    btn.id='osxComposeBtn'; btn.type='button'; btn.className='icon-btn'; btn.title='Эмодзи, стикеры и быстрые ответы'; btn.textContent='😊';
    var menu=document.createElement('div'); menu.id='osxComposeMenu'; menu.className='osx-compose-menu';
    function hookClose(realBtn, key){ if(!realBtn) return; realBtn.addEventListener('click', function(){ closeExcept(key); setTimeout(function(){ menu.classList.remove('show'); btn.classList.remove('active'); },0); }, true); }
    function addItem(realBtn, label){
      if(!realBtn) return;
      var it=document.createElement('div'); it.className='osx-compose-item';
      realBtn.classList.add('osx-in-compose');
      it.appendChild(realBtn);
      var sp=document.createElement('span'); sp.textContent=label; it.appendChild(sp);
      it.addEventListener('click', function(e){ if(e.target!==realBtn){ try{ realBtn.click(); }catch(_){ } } });
      menu.appendChild(it);
    }
    hookClose(emoji,'emoji'); hookClose(stk,'sticker'); hookClose(quick,'quick');
    addItem(emoji, 'Эмодзи');
    addItem(stk, 'Стикеры и GIF');
    addItem(quick, 'Быстрые ответы');
    btn.addEventListener('click', function(e){ e.stopPropagation(); var show=!menu.classList.contains('show'); closeExcept(''); menu.classList.toggle('show', show); btn.classList.toggle('active', show); });
    document.addEventListener('click', function(e){ if(menu.classList.contains('show') && !menu.contains(e.target) && e.target!==btn){ menu.classList.remove('show'); btn.classList.remove('active'); } });
    document.addEventListener('keydown', function(e){ if(e.key==='Escape'){ menu.classList.remove('show'); btn.classList.remove('active'); } });
    row.insertBefore(btn, mi);
    row.appendChild(menu);
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', function(){ setTimeout(build,400); }); else setTimeout(build,400);
})();
