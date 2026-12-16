/* OSANTIX · Шапка профиля в настройках
   Фича-модуль (блок патча). */
(function(){
  function $(id){ return document.getElementById(id); }
  function txt(id){ var e=$(id); return e ? (e.textContent||e.value||'').trim() : ''; }
  function build(){
    var sm=$('settingsModal'); if(!sm) return;
    var mc=sm.querySelector('.modal-content'); if(!mc) return;
    var head=mc.querySelector('.osx-tgsh');
    if(!head){
      head=document.createElement('div'); head.className='osx-tgsh';
      head.innerHTML='<img class="osx-tgsh-av" id="osxTgshAv" alt=""><div class="osx-tgsh-main"><div class="osx-tgsh-name" id="osxTgshName">\u041f\u0440\u043e\u0444\u0438\u043b\u044c</div><div class="osx-tgsh-sub" id="osxTgshSub"></div></div><span class="osx-tgsh-edit">\u0418\u0437\u043c\u0435\u043d\u0438\u0442\u044c <i class="fas fa-chevron-right"></i></span>';
      head.addEventListener('click', function(){ sm.classList.remove('active'); var e=$('editProfileBtn'); if(e) e.click(); });
      var h2=mc.querySelector('h2');
      if(h2 && h2.nextSibling){ mc.insertBefore(head, h2.nextSibling); }
      else if(h2){ mc.appendChild(head); }
      else { mc.insertBefore(head, mc.firstChild); }
    }
    // синхронизация данных из DOM
    var av=$('osxTgshAv'), src=$('avatarImg');
    if(av){ if(src&&src.src){ av.src=src.src; } else { av.src='https://placehold.co/58x58/5288c1/white?text=U'; } av.onerror=function(){ this.onerror=null; this.src='https://placehold.co/58x58/5288c1/white?text=U'; }; }
    var nm=$('osxTgshName'); var dn=txt('displayNameText'); if(nm&&dn) nm.textContent=dn;
    var sub=$('osxTgshSub'); var un=txt('usernameText');
    if(sub){ un=un.replace(/^@+/,''); sub.textContent = un ? ('@'+un) : ''; }
  }
  var sm=$('settingsModal');
  if(sm && window.MutationObserver){
    new MutationObserver(function(){ if(sm.classList.contains('active')){ setTimeout(build,30); setTimeout(build,220); } }).observe(sm,{attributes:true,attributeFilter:['class']});
  }
  document.addEventListener('DOMContentLoaded', function(){ if(sm&&sm.classList.contains('active')) build(); });
})();
