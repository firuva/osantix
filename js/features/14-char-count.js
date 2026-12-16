/* OSANTIX · Счётчик символов в поле ввода
   Фича-модуль (блок патча). */
(function(){
  var MAX=4000, WARN=3500, SHOW=1500;
  function init(){
    var mi=document.getElementById('messageInput'); var row=document.querySelector('.input-row'); if(!mi||!row) return;
    if(document.getElementById('osxCharCount')) return;
    var c=document.createElement('div'); c.id='osxCharCount'; c.className='osx-char-count'; row.appendChild(c);
    function upd(){ var n=(mi.value||'').length; if(n>=SHOW){ c.textContent=n+' / '+MAX; c.classList.add('show'); c.classList.toggle('danger', n>=MAX); c.classList.toggle('warn', n>=WARN && n<MAX); } else { c.classList.remove('show'); c.classList.remove('warn'); c.classList.remove('danger'); } }
    mi.addEventListener('input', upd); mi.addEventListener('keyup', upd);
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
