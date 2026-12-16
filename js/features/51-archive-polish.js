/* OSANTIX · Полировка архива чатов
   Фича-модуль (блок патча). */
(function(){
 if(window.__osxArchivePolish) return; window.__osxArchivePolish=true;
 function $(id){return document.getElementById(id)}
 function uid(){try{return (window.currentUser||currentUser||{}).uid||'anon'}catch(e){return'anon'}}
 function key(){return 'osantix_archived_'+uid()}
 function arr(){try{return JSON.parse(localStorage.getItem(key())||'[]')}catch(e){return[]}}
 function save(a){try{localStorage.setItem(key(),JSON.stringify([...new Set(a)]))}catch(e){}}
 window.osxArchiveChat=function(id){var a=arr(); if(!a.includes(id))a.push(id); save(a); try{renderChatList()}catch(e){}; try{showToast('🗄️ Чат перемещён в архив',true)}catch(e){}}
 window.osxUnarchiveChat=function(id){save(arr().filter(x=>x!==id)); try{renderChatList()}catch(e){}; try{showToast('↩️ Чат возвращён из архива',true)}catch(e){}}
 window.__archBtnHtml=function(id, archived){return '<button class="chat-pin-btn chat-arch-btn '+(archived?'is-archived':'')+'" data-arch="'+id+'" title="'+(archived?'Вернуть из архива':'В архив')+'">'+(archived?'↩️':'🗄️')+'</button>'}
 window.__renderArchiveToggle=function(count,showing){var bar=$('archiveToggle'); if(!bar)return; document.body.classList.toggle('osx-archive-mode',!!showing); if(!count&&!showing){bar.style.display='none';return} bar.style.display='flex'; bar.innerHTML='<span>'+(showing?'← Все чаты':'🗄️ Архив чатов')+'</span><span style="margin-left:auto;opacity:.75;font-size:12px;">'+count+'</span>'; var hint=$('osxArchiveHint'); if(!hint){hint=document.createElement('div');hint.id='osxArchiveHint';hint.className='osx-archive-hint';bar.insertAdjacentElement('afterend',hint)} hint.textContent=showing?'Здесь лежат скрытые из основного списка чаты':'Совет: нажми 🗄️ у чата, чтобы скрыть его в архив'; hint.style.display=count||showing?'block':'none'}
 var oldToggle=window.__toggleArchive; window.__toggleArchive=function(){window.__showArchived=!window.__showArchived; try{renderChatList()}catch(e){try{loadChats()}catch(_){}}}
 function fixEmpty(){var cl=$('chatsList'); if(!cl)return; if(window.__showArchived && /В архиве пусто/.test(cl.textContent||'')){cl.innerHTML='<div class="osx-archive-empty"><div class="ico">🗄️</div><b>Архив пуст</b><span>Перемещай сюда чаты, которые не нужны в основном списке.</span></div>'}}
 function bindSwipe(){var cl=$('chatsList'); if(!cl||cl.__archSwipe)return; cl.__archSwipe=1; var sx=0,sy=0,item=null; cl.addEventListener('touchstart',e=>{item=e.target.closest('.chat-item[data-chat-id]'); if(!item)return; var t=e.touches[0];sx=t.clientX;sy=t.clientY},{passive:true}); cl.addEventListener('touchmove',e=>{if(!item)return; var t=e.touches[0],dx=t.clientX-sx; if(dx<-38&&Math.abs(t.clientY-sy)<35)item.classList.add('osx-swipe-archiving')},{passive:true}); cl.addEventListener('touchend',e=>{if(!item)return; if(item.classList.contains('osx-swipe-archiving')){ if(window.__showArchived) window.osxUnarchiveChat(item.dataset.chatId); else window.osxArchiveChat(item.dataset.chatId);} item.classList.remove('osx-swipe-archiving'); item=null},{passive:true})}
 setInterval(()=>{fixEmpty();bindSwipe()},700)
})();
