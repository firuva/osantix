/* OSANTIX · Анимированный пузырь «печатает…»
   Фича-модуль (блок патча). */
(function(){
  'use strict';
  // Animated typing bubble in the conversation, mirrors the header "печатает…" state.
  var mc=null, bubble=null;
  function ensure(){ if(bubble && document.body.contains(bubble)) return bubble; bubble=document.createElement('div'); bubble.className='osx-typing-bubble'; bubble.innerHTML='<span class="osx-td"></span><span class="osx-td"></span><span class="osx-td"></span><span class="osx-live-bubble-text"></span>'; document.body.appendChild(bubble); return bubble; }
  function place(){ var r=mc.getBoundingClientRect(); bubble.style.left=(r.left+14)+'px'; bubble.style.top=(r.bottom-44)+'px'; }
  function typingNow(){ try{ var el=document.getElementById('headerStatusText'); if(!el) return false; return (el.innerText||'').indexOf('\u043f\u0435\u0447\u0430\u0442\u0430\u0435\u0442')>=0; }catch(e){ return false; } }
  function tick(){
    mc=mc||document.getElementById('messagesContainer');
    if(!mc) return;
    if(mc.offsetParent===null){ if(bubble) bubble.classList.remove('show'); return; }
    if(typingNow()){ ensure(); var tx=bubble.querySelector('.osx-live-bubble-text'); if(tx){ tx.textContent=window.__osxLiveTypingPreview?(' '+window.__osxLiveTypingPreview):''; tx.style.display=window.__osxLiveTypingPreview?'inline-block':'none'; } place(); bubble.classList.add('show'); }
    else if(bubble){ bubble.classList.remove('show'); }
  }
  function init(){ if(!document.getElementById('messagesContainer')){ setTimeout(init,500); return; } setInterval(tick,500); window.addEventListener('resize', tick, {passive:true}); tick(); }
  init();
}());
