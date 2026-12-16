/* OSANTIX · Крестики закрытия модалок
   Фича-модуль (блок патча). */
(function(){
  function add(){
    var list=document.querySelectorAll('.modal > .modal-content');
    for(var i=0;i<list.length;i++){
      var mc=list[i];
      if(mc.getAttribute('data-osx-x')) continue;
      if(mc.querySelector('.osx-x')){ mc.setAttribute('data-osx-x','1'); continue; }
      var modal=mc.parentNode; if(!modal||!modal.classList) continue;
      var foot=mc.querySelector('.modal-footer');
      var x=document.createElement('button');
      x.type='button'; x.className='osx-x'; x.title='Закрыть';
      x.setAttribute('aria-label','Закрыть'); x.textContent='✕';
      (function(modal,foot){
        x.onclick=function(){
          var cb=null;
          if(foot){ var bs=foot.querySelectorAll('button');
            for(var j=0;j<bs.length;j++){ var t=(bs[j].textContent||'').trim().toLowerCase();
              if(t==='закрыть'||t==='отмена'){ cb=bs[j]; break; } } }
          if(cb) cb.click(); else modal.classList.remove('active');
        };
      })(modal,foot);
      mc.insertBefore(x, mc.firstChild);
      mc.setAttribute('data-osx-x','1');
      if(foot){ var bs2=foot.querySelectorAll('button'); var only=bs2.length>0;
        for(var k=0;k<bs2.length;k++){ var tt=(bs2[k].textContent||'').trim().toLowerCase();
          if(tt!=='закрыть'&&tt!=='отмена'){ only=false; break; } }
        if(only) foot.style.display='none'; }
    }
  }
  if(document.readyState!=='loading') add(); else document.addEventListener('DOMContentLoaded', add);
  setInterval(add, 1500);
})();
