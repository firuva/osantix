/* OSANTIX · Авто-рост поля ввода
   Фича-модуль (блок патча). */
(function(){
  'use strict';
  function mi(){ return document.getElementById('messageInput'); }
  function resize(el){ if(!el) return; el.style.height='auto'; var h=Math.min(el.scrollHeight, 144); el.style.height=h+'px'; el.style.overflowY = el.scrollHeight>144 ? 'auto' : 'hidden'; }
  function bind(){
    var el=mi(); if(!el || el.dataset.osxGrow) return; el.dataset.osxGrow='1';
    if(el.tagName!=='TEXTAREA') return;
    el.addEventListener('input', function(){ resize(el); });
    // hint about Shift+Enter while typing multiline-capable
    el.addEventListener('focus', function(){ var hint=document.querySelector('.osx-hint-newline'); if(hint) hint.classList.add('show'); setTimeout(function(){ if(hint) hint.classList.remove('show'); }, 2600); });
    resize(el);
  }
  // reset height after a send (value cleared programmatically -> no input event)
  document.addEventListener('keydown', function(e){
    if(e.target && e.target.id==='messageInput' && e.key==='Enter' && !e.shiftKey){ setTimeout(function(){ resize(mi()); }, 10); }
  }, true);
  document.addEventListener('click', function(e){
    var t=e.target.closest ? e.target.closest('#sendBtn') : null;
    if(t){ setTimeout(function(){ resize(mi()); }, 10); }
  }, true);
  // create the newline hint element once
  function ensureHint(){
    if(document.querySelector('.osx-hint-newline')) return;
    var row=document.querySelector('.input-row'); if(!row) return;
    var host=row.parentNode||row; if(getComputedStyle(host).position==='static') host.style.position='relative';
    var h=document.createElement('div'); h.className='osx-hint-newline'; h.textContent='Shift+Enter \u2014 \u043d\u043e\u0432\u0430\u044f \u0441\u0442\u0440\u043e\u043a\u0430';
    host.appendChild(h);
  }
  function init(){ bind(); ensureHint(); }
  if(document.readyState!=='loading') init(); else document.addEventListener('DOMContentLoaded', init);
  var t=0, iv=setInterval(function(){ t++; bind(); ensureHint(); if((mi()&&mi().dataset.osxGrow)||t>60) clearInterval(iv); }, 600);
})();
