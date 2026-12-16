/* OSANTIX · Режим призрака (ghost)
   Фича-модуль (блок патча). */
(function(){
  function uid(){ try{ if(typeof currentUser!=='undefined' && currentUser && currentUser.uid) return currentUser.uid; }catch(e){} try{ if(typeof auth!=='undefined' && auth && auth.currentUser) return auth.currentUser.uid; }catch(e){} try{ if(window.firebase && firebase.auth && firebase.auth().currentUser) return firebase.auth().currentUser.uid; }catch(e){} return null; }
  function DB(){ try{ if(typeof db!=='undefined' && db) return db; }catch(e){} try{ if(window.firebase && firebase.firestore) return firebase.firestore(); }catch(e){} return null; }
  function invKey(u){ return 'osantix_invisible_'+u; }
  function pushPresence(online){ var u=uid(), d=DB(); if(u&&d){ try{ d.collection('users').doc(u).update({ online:!!online, lastSeen:new Date() }); }catch(e){} } }

  window.osxGhost = function(on, silent){
    on=!!on;
    var u=uid();
    try{ if(u) localStorage.setItem(invKey(u), on?'1':'0'); }catch(e){}
    try{ localStorage.setItem('osantix-ghost', on?'1':'0'); }catch(e){}
    document.body.classList.toggle('tg-ghost', on);
    var bg=document.getElementById('tgBurger'); if(bg) bg.classList.toggle('osx-ghosting', on);
    var sw=document.getElementById('tgSwGhost'); if(sw) sw.classList.toggle('on', on);
    if(on){
      try{ if(typeof presenceInterval!=='undefined' && presenceInterval){ clearInterval(presenceInterval); presenceInterval=null; } }catch(e){}
      pushPresence(false);
      if(!window.__invisGuard){
        window.__invisGuard=setInterval(function(){
          var uu=uid(); if(!uu) return;
          var inv=false; try{ inv=localStorage.getItem(invKey(uu))==='1'; }catch(e){}
          if(!inv){ if(window.__invisGuard){ clearInterval(window.__invisGuard); window.__invisGuard=null; } return; }
          try{ if(typeof presenceInterval!=='undefined' && presenceInterval){ clearInterval(presenceInterval); presenceInterval=null; } }catch(e){}
          pushPresence(false);
        }, 30000);
      }
    } else {
      try{ if(window.__invisGuard){ clearInterval(window.__invisGuard); window.__invisGuard=null; } }catch(e){}
      pushPresence(true);
    }
    if(!silent){ try{ if(typeof toast==='function') toast(on?'👻 Режим призрака включён — вы офлайн для всех':'Режим призрака выключен — вы снова в сети', true); }catch(e){} }
  };

  // При входе: если призрак был включён — восстанавливаем невидимость
  function syncGhost(){
    var u=uid(); if(!u) return false;
    var pref=false, inv=false;
    try{ pref=localStorage.getItem('osantix-ghost')==='1'; }catch(e){}
    try{ inv=localStorage.getItem(invKey(u))==='1'; }catch(e){}
    if(pref||inv){ window.osxGhost(true, true); }
    return true;
  }
  var tries=0;
  var t=setInterval(function(){ tries++; if(syncGhost()||tries>60){ clearInterval(t); } }, 1500);
  try{ if(window.firebase && firebase.auth){ firebase.auth().onAuthStateChanged(function(user){ if(user){ setTimeout(syncGhost, 2600); } }); } }catch(e){}
})();
