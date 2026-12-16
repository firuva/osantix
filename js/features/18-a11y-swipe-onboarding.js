/* OSANTIX · Aria-подписи, свайп сайдбара, онбординг-подсказка
   Фича-модуль (блок патча). */
/* OSANTIX · этап 8: доступность, жесты, онбординг */
(function(){
  function ready(fn){ if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',fn); else fn(); }
  function aria(){
    var map=[['audioBtn','Записать голосовое сообщение'],['loginBtn','Войти'],['registerBtn','Зарегистрироваться'],['osxHelpBtn','Горячие клавиши'],['lockNowBtn','Заблокировать приложение'],['sidebarToggle','Открыть список чатов']];
    map.forEach(function(p){ var el=document.getElementById(p[0]); if(el && !el.getAttribute('aria-label')) el.setAttribute('aria-label',p[1]); });
    document.querySelectorAll('.icon-btn').forEach(function(b){ if(!b.getAttribute('aria-label')){ var t=b.getAttribute('title'); if(t) b.setAttribute('aria-label',t); } });
  }
  function gestures(){
    var sb=document.querySelector('.sidebar'); if(!sb) return;
    var x0=null,y0=null,t0=0,track=false;
    document.addEventListener('touchstart', function(e){
      if(window.innerWidth>768 || e.touches.length!==1){ track=false; return; }
      var t=e.touches[0]; x0=t.clientX; y0=t.clientY; t0=Date.now();
      track = sb.classList.contains('open') || x0<28;
    }, {passive:true});
    document.addEventListener('touchend', function(e){
      if(!track || x0===null){ x0=null; return; } track=false;
      var t=e.changedTouches[0]; var dx=t.clientX-x0; var dy=t.clientY-y0; var dt=Date.now()-t0; x0=null;
      if(dt>600 || Math.abs(dx)<60 || Math.abs(dy)>Math.abs(dx)) return;
      if(dx>0 && !sb.classList.contains('open')) sb.classList.add('open');
      else if(dx<0 && sb.classList.contains('open')) sb.classList.remove('open');
    }, {passive:true});
  }
  function tip(){
    try{ if(localStorage.getItem('osxTipSeen')) return; }catch(_){ return; }
    var auth=document.getElementById('authScreen'); if(auth && auth.offsetParent!==null) return;
    var app=document.getElementById('appContainer'); if(!app || app.offsetParent===null) return;
    if(document.querySelector('.osx-tip-card')) return;
    var c=document.createElement('div'); c.className='osx-tip-card';
    c.innerHTML='<div>👋 <b>Добро пожаловать в OSANTIX!</b><br>Нажмите <b>Ctrl/⌘ + /</b> — список горячих клавиш. На телефоне свайп вправо открывает чаты.</div><button class="osx-tip-x" type="button">Понятно</button>';
    document.body.appendChild(c);
    requestAnimationFrame(function(){ c.classList.add('show'); });
    function close(){ c.classList.remove('show'); try{ localStorage.setItem('osxTipSeen','1'); }catch(_){ } setTimeout(function(){ if(c.parentNode) c.parentNode.removeChild(c); }, 300); }
    c.querySelector('.osx-tip-x').onclick=close;
    setTimeout(function(){ if(document.body.contains(c)) close(); }, 30000);
  }
  ready(function(){ aria(); gestures(); setTimeout(tip, 2500); setTimeout(aria, 4000); });
})();
