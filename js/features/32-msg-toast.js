/* OSANTIX · Внутренние тосты о новых сообщениях
   Фича-модуль (блок патча). */
(function(){
  'use strict';
  // In-app toast for new DM messages while you're elsewhere (clickable -> opens chat).
  var prev={}; var initialized=false; var wrap=null;
  function ts(c){ try{ if(!c||!c.updatedAt) return 0; return c.updatedAt.getTime?c.updatedAt.getTime():+new Date(c.updatedAt); }catch(e){ return 0; } }
  function uid(){ try{ return window.currentUser && currentUser.uid; }catch(e){ return null; } }
  function seenMap(){ try{ return JSON.parse(localStorage.getItem('osantix_seen_'+uid())||'{}'); }catch(e){ return {}; } }
  function ensureWrap(){ if(wrap && document.body.contains(wrap)) return wrap; wrap=document.createElement('div'); wrap.id='osxMsgToastWrap'; wrap.className='osx-msg-toast-wrap'; document.body.appendChild(wrap); return wrap; }

  function notify(c){
    ensureWrap();
    var card=document.createElement('div'); card.className='osx-msg-toast';
    var ava=document.createElement('img'); ava.className='osx-mt-ava'; ava.alt='';
    var fb='https://placehold.co/40x40/5865f2/white?text=U';
    try{ ava.src=(window.sanitizeUrl?sanitizeUrl(c.avatar):c.avatar)||fb; }catch(e){ ava.src=fb; }
    ava.onerror=function(){ this.onerror=null; this.src=fb; };
    var body=document.createElement('div'); body.className='osx-mt-body';
    var nm=document.createElement('div'); nm.className='osx-mt-name'; nm.textContent=c.name||'\u0421\u043e\u043e\u0431\u0449\u0435\u043d\u0438\u0435';
    var tx=document.createElement('div'); tx.className='osx-mt-text'; tx.textContent=(c.lastMessage||'').slice(0,90); try{ if(window.__previewText){ window.__previewText(c.pid).then(function(t){ if(t){ tx.textContent=String(t).slice(0,90); } }); } }catch(e){}
    body.appendChild(nm); body.appendChild(tx);
    var x=document.createElement('button'); x.className='osx-mt-x'; x.setAttribute('aria-label','\u0417\u0430\u043a\u0440\u044b\u0442\u044c'); x.innerHTML='&times;';
    card.appendChild(ava); card.appendChild(body); card.appendChild(x);
    function remove(){ card.classList.remove('show'); setTimeout(function(){ if(card.parentNode) card.parentNode.removeChild(card); }, 240); }
    card.addEventListener('click', function(e){ if(e.target===x||x.contains(e.target)) return; try{ if(window.openChat) window.openChat(c.pid, c.name, c.avatar); }catch(_){ } remove(); });
    x.addEventListener('click', function(e){ e.stopPropagation(); remove(); });
    wrap.appendChild(card);
    while(wrap.children.length>3){ wrap.removeChild(wrap.firstChild); }
    requestAnimationFrame(function(){ card.classList.add('show'); });
    setTimeout(remove, 5200);
  }

  function check(){
    if(!uid()) { initialized=false; prev={}; return; }
    var chats=window.__chatsCache||[];
    var firstRun=!initialized;
    var sm=seenMap();
    for(var i=0;i<chats.length;i++){
      var c=chats[i]; if(!c||!c.pid) continue;
      var t=ts(c); var was=prev[c.pid]||0; prev[c.pid]=t;
      if(firstRun) continue;
      if(t<=was) continue;
      if(c.pid===window.currentChatWith) continue;
      try{ if(window.__isMuted && window.__isMuted(c.pid)) continue; }catch(e){}
      var seen=sm[c.pid]||0; if(t<=seen) continue;
      notify(c);
    }
    initialized=true;
  }
  setInterval(check, 1300);
}());
