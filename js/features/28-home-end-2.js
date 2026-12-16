/* OSANTIX · Home/End — прокрутка чата (дубль)
   Фича-модуль (блок патча). */
(function(){
  'use strict';
  // End/Home scroll the message list (when not typing and a chat is open)
  document.addEventListener('keydown', function(e){
    if(e.key!=='End' && e.key!=='Home') return;
    if(e.ctrlKey||e.metaKey||e.altKey) return;
    var ae=document.activeElement;
    if(ae && (ae.tagName==='INPUT'||ae.tagName==='TEXTAREA'||ae.isContentEditable)) return;
    if(document.querySelector('.modal.active, .osx-keys-ov')) return;
    var mc=document.getElementById('messagesContainer');
    if(!mc || mc.offsetParent===null) return;
    e.preventDefault();
    try{ mc.scrollTo({ top: e.key==='End'? mc.scrollHeight : 0, behavior:'smooth' }); }
    catch(_){ mc.scrollTop = e.key==='End'? mc.scrollHeight : 0; }
  });
})();
