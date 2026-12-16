/* OSANTIX · Клик по имени/аватару — профиль, секция «Прочее» в настройках
   Фича-модуль (блок патча). */
(function(){
  'use strict';
  function getUid(msgEl){
    if(!msgEl) return '';
    var u=msgEl.dataset?msgEl.dataset.from:'';
    if(!u){ try{ if(window.currentMode!=='group') u=(typeof currentChatWith!=='undefined'?currentChatWith:(window.currentChatWith||'')); }catch(_){ u=window.currentChatWith||''; } }
    return u||'';
  }
  // 1) click sender name/avatar in a message -> open that user's profile
  document.addEventListener('click', function(e){
    var info=e.target.closest&&e.target.closest('.message-info');
    if(!info) return;
    var msgEl=info.closest('.message'); if(!msgEl) return;
    if(msgEl.classList.contains('own')) return;
    var uid=getUid(msgEl);
    if(uid && typeof window.showUserProfile==='function'){ e.preventDefault(); e.stopPropagation(); window.showUserProfile(uid); }
  }, true);
  // 2) double-click a message -> quick reply (convenience)
  document.addEventListener('dblclick', function(e){
    if(e.target.closest('a, img, audio, video, button, input, textarea, .message-media, .msg-reply-quote, .message-info, .osx-ctx-menu')) return;
    var m=e.target.closest('.message'); if(!m) return;
    var sel=window.getSelection&&window.getSelection().toString();
    if(sel) return;
    if(window.setReplyTo && m.dataset && m.dataset.mid){ e.preventDefault(); window.setReplyTo(m.dataset.mid); if(window.showToast) showToast('\u21a9\ufe0f \u041e\u0442\u0432\u0435\u0442', true); }
  }, true);
  // 3) Esc closes the profile modal
  document.addEventListener('keydown', function(e){
    if(e.key==='Escape'){ var vp=document.getElementById('viewProfileModal'); if(vp&&vp.classList.contains('active')) vp.classList.remove('active'); }
  });
  // 4) move «binds» (hotkeys) into Settings -> Прочее
  function openBinds(){ try{ if(window.osxOpenHotkeys) return window.osxOpenHotkeys(); }catch(_){ } try{ var b=document.getElementById('osxHelpBtn'); if(b) b.click(); }catch(_){ } }
  function ensureMiscSettings(){
    var modal=document.getElementById('settingsModal'); if(!modal) return;
    if(document.getElementById('osxMiscSection')) return;
    var footer=modal.querySelector('.modal-footer');
    var sec=document.createElement('div'); sec.id='osxMiscSection';
    sec.style.cssText='padding:14px 0;border-top:1px solid var(--border);margin-top:6px;';
    sec.innerHTML='<h4 style="margin:0 0 12px;font-size:15px;display:flex;align-items:center;gap:8px;">\ud83e\udde9 \u041f\u0440\u043e\u0447\u0435\u0435</h4>';
    var kb=document.createElement('button'); kb.type='button'; kb.className='small-btn'; kb.style.textAlign='left';
    kb.innerHTML='\u2328\ufe0f \u0413\u043e\u0440\u044f\u0447\u0438\u0435 \u043a\u043b\u0430\u0432\u0438\u0448\u0438 (\u0431\u0438\u043d\u0434\u044b)';
    kb.addEventListener('click', function(){ try{ modal.classList.remove('active'); }catch(_){ } openBinds(); });
    sec.appendChild(kb);
    if(footer&&footer.parentNode){ footer.parentNode.insertBefore(sec, footer); } else { modal.appendChild(sec); }
  }
  (function watch(){
    var modal=document.getElementById('settingsModal');
    if(!modal){ setTimeout(watch,600); return; }
    try{ var mo=new MutationObserver(function(){ if(modal.classList.contains('active')) ensureMiscSettings(); }); mo.observe(modal,{attributes:true,attributeFilter:['class']}); }catch(_){ }
    if(modal.classList.contains('active')) ensureMiscSettings();
  })();
  // remove the floating help button entirely (also hidden via CSS)
  (function killHelp(){ var t=0, iv=setInterval(function(){ t++; var b=document.getElementById('osxHelpBtn'); if(b){ b.style.display='none'; } if(t>40) clearInterval(iv); }, 700); })();
})();
