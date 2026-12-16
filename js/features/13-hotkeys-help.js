/* OSANTIX · Модалка горячих клавиш
   Фича-модуль (блок патча). */
(function(){
  function sec(title,rows){ var h='<div class="osx-hk-sec">'+title+'</div>'; rows.forEach(function(r){ h+='<div class="osx-hk-row"><span class="osx-hk-k">'+r[0]+'</span><span class="osx-hk-d">'+r[1]+'</span></div>'; }); return h; }
  function buildModal(){
    var ex=document.getElementById('osxHkModal'); if(ex) return ex;
    var m=document.createElement('div'); m.id='osxHkModal'; m.className='osx-hk-modal';
    m.innerHTML='<div class="osx-hk-box"><div class="osx-hk-head"><b><i class="fas fa-keyboard"></i> Горячие клавиши</b><button class="osx-hk-x" type="button">✕</button></div><div class="osx-hk-body">'+
      sec('Чат',[['Ctrl/⌘ + K','Поиск по чатам'],['Enter','Отправить сообщение'],['⚡','Быстрые ответы (шаблоны)']])+
      sec('Звонок',[['Пробел','Рация (если включена)'],['M','Микрофон вкл/выкл'],['D','Оглушить (звук+микро)'],['V','Камера'],['S','Демонстрация экрана'],['F','Во весь экран'],['шестерёнка','Бинды настраиваются в звонке']])+
      sec('Навигация',[['Home / End','К началу / концу чата'],['Свайп ↔','Открыть/закрыть чаты (моб.)']])+
      sec('Общее',[['Ctrl/⌘ + /','Эта справка'],['Esc','Закрыть окно'],['Ctrl + Shift + R','Обновить после апдейта']])+
      '</div></div>';
    document.body.appendChild(m);
    m.addEventListener('click', function(e){ if(e.target===m) closeM(); });
    m.querySelector('.osx-hk-x').onclick=closeM;
    return m;
  }
  function openM(){ var m=buildModal(); m.classList.add('show'); }
  function closeM(){ var m=document.getElementById('osxHkModal'); if(m) m.classList.remove('show'); }
  window.osxOpenHotkeys=openM;
  function init(){
    if(document.getElementById('osxHelpBtn')) return;
    var b=document.createElement('button'); b.id='osxHelpBtn'; b.className='osx-help-btn'; b.type='button'; b.title='Горячие клавиши (Ctrl+/)'; b.innerHTML='<i class="fas fa-question"></i>';
    b.onclick=function(e){ e.stopPropagation(); openM(); };
    document.body.appendChild(b);
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', init); else init();
  document.addEventListener('keydown', function(e){
    var mod=e.ctrlKey||e.metaKey;
    if(mod && (e.key==='k'||e.key==='K')){ var sEl=document.getElementById('chatFilterInput'); if(sEl){ e.preventDefault(); sEl.focus(); try{ sEl.select(); }catch(_){} } return; }
    if(mod && e.key==='/'){ e.preventDefault(); var m=document.getElementById('osxHkModal'); if(m&&m.classList.contains('show')) closeM(); else openM(); return; }
    if(e.key==='Escape'){ var mm=document.getElementById('osxHkModal'); if(mm&&mm.classList.contains('show')) closeM(); }
  });
})();
