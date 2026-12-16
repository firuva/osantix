/* OSANTIX · Esc — закрыть lightbox / отменить ответ
   Фича-модуль (блок патча). */
(function(){
  'use strict';
  // Esc: close image lightbox, otherwise cancel an active reply
  document.addEventListener('keydown', function(e){
    if(e.key!=='Escape') return;
    var lb=document.querySelector('.osx-lightbox');
    if(lb){
      var x=lb.querySelector('.osx-lightbox-x');
      if(x){ x.click(); } else { lb.remove(); }
      return;
    }
    if(window.__replyingTo){
      var b=document.getElementById('replyBanner');
      if(b && b.classList.contains('show') && window.clearReply){ window.clearReply(); }
    }
  });
}());
