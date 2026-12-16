/* OSANTIX · Фокус ввода с клавиатуры, Esc для модалок
   Фича-модуль (блок патча). */
(function(){
  'use strict';
  // 1) type anywhere -> focus the message input (Telegram-style)
  document.addEventListener('keydown', function(e){
    if(e.ctrlKey||e.metaKey||e.altKey) return;
    if(!e.key || e.key.length!==1) return;
    var ae=document.activeElement;
    if(ae && (ae.tagName==='INPUT'||ae.tagName==='TEXTAREA'||ae.isContentEditable)) return;
    if(document.querySelector('.modal.active, .osx-keys-ov, .osx-ctx-menu, .osx-cmdk')) return;
    var inp=document.getElementById('messageInput');
    if(inp && inp.offsetParent!==null && !inp.disabled){ inp.focus(); }
  });
  // 2) Esc closes the topmost open modal
  document.addEventListener('keydown', function(e){
    if(e.key!=='Escape') return;
    var open=Array.prototype.slice.call(document.querySelectorAll('.modal.active'));
    if(open.length){ open[open.length-1].classList.remove('active'); }
  });
})();
