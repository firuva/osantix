/* OSANTIX · Мьют по таймеру, отложенная отправка, стикеры, вкладки папок
   Фича-модуль (блок патча). */
(function(){
  'use strict';
  function $(id){ return document.getElementById(id); }
  function uid(){ try { return currentUser && currentUser.uid; } catch(e){ return null; } }
  var LS = window.localStorage;
  function toast(m){ try { if (window.showToast) window.showToast(m); } catch(e){} }
  function escq(s){ return (s||'').replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
  function rerender(){ try { if (typeof renderChatList==='function') renderChatList(); } catch(e){} }

  /* 1. TIMED MUTE */
  function muteUntilMap(){ try { return JSON.parse(LS.getItem('osantix_mute_until_'+uid())||'{}'); } catch(e){ return {}; } }
  function setMuteUntil(m){ try { LS.setItem('osantix_mute_until_'+uid(), JSON.stringify(m)); } catch(e){} }
  function permMutedArr(){ try { return JSON.parse(LS.getItem('osantix_muted_'+uid())||'[]'); } catch(e){ return []; } }
  function setPermMuted(a){ try { LS.setItem('osantix_muted_'+uid(), JSON.stringify(a)); } catch(e){} }
  window.__isMuted = function(pid){
    try {
      if (permMutedArr().indexOf(pid) >= 0) return true;
      var m = muteUntilMap();
      if (m[pid] && m[pid] > Date.now()) return true;
      if (m[pid] && m[pid] <= Date.now()) { delete m[pid]; setMuteUntil(m); }
    } catch(e){}
    return false;
  };
  var _origMuteInd = window.__muteIndicator;
  window.__muteIndicator = function(pid){
    var base=''; try { base = _origMuteInd ? _origMuteInd(pid) : ''; } catch(e){}
    try { if (LS.getItem('osantix_draft_dm_'+pid)) base += '<span title="\u0427\u0435\u0440\u043d\u043e\u0432\u0438\u043a" style="font-size:11px;margin-left:4px;opacity:0.75;">\u270f\ufe0f</span>'; } catch(e){}
    return base;
  };
  function closeMini(){ document.querySelectorAll('.osx-mini-menu').forEach(function(el){ el.remove(); }); }
  function muteMenu(pid, anchor){
    closeMini();
    var menu=document.createElement('div'); menu.className='osx-mini-menu';
    var muted = window.__isMuted(pid);
    var opts = muted ? [['\ud83d\udd14 \u0412\u043a\u043b\u044e\u0447\u0438\u0442\u044c \u0437\u0432\u0443\u043a',0]] : [['\ud83d\udd15 \u041d\u0430 1 \u0447\u0430\u0441',3600000],['\ud83d\udd15 \u041d\u0430 8 \u0447\u0430\u0441\u043e\u0432',28800000],['\ud83d\udd15 \u0414\u043e \u0432\u043a\u043b\u044e\u0447\u0435\u043d\u0438\u044f',-1]];
    opts.forEach(function(o){ var b=document.createElement('button'); b.textContent=o[0]; b.onclick=function(ev){ ev.stopPropagation(); applyMute(pid,o[1]); closeMini(); }; menu.appendChild(b); });
    document.body.appendChild(menu);
    var r=anchor.getBoundingClientRect();
    menu.style.top=(r.bottom+4)+'px';
    menu.style.left=Math.max(8, Math.min(r.left, window.innerWidth-180))+'px';
    setTimeout(function(){ document.addEventListener('click', closeMini, { once:true }); }, 0);
  }
  function applyMute(pid, ms){
    var perm=permMutedArr(), m=muteUntilMap();
    var i=perm.indexOf(pid); if(i>=0) perm.splice(i,1); delete m[pid];
    if (ms===-1) perm.push(pid); else if (ms>0) m[pid]=Date.now()+ms;
    setPermMuted(perm); setMuteUntil(m); rerender();
    toast(ms===0?'\ud83d\udd14 \u0417\u0432\u0443\u043a \u0432\u043a\u043b\u044e\u0447\u0451\u043d':'\ud83d\udd15 \u0423\u0432\u0435\u0434\u043e\u043c\u043b\u0435\u043d\u0438\u044f \u043e\u0442\u043a\u043b\u044e\u0447\u0435\u043d\u044b');
  }
  document.addEventListener('click', function(e){
    var btn = e.target.closest && e.target.closest('.chat-mute-btn');
    if (!btn) return;
    e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation();
    var item = btn.closest('.chat-item[data-chat-id]');
    var pid = btn.getAttribute('data-mute') || (item && item.getAttribute('data-chat-id'));
    if (pid) muteMenu(pid, btn);
  }, true);

  /* 2. SCHEDULED SEND */
  function schedArr(){ try { return JSON.parse(LS.getItem('osantix_sched_'+uid())||'[]'); } catch(e){ return []; } }
  function setSched(a){ try { LS.setItem('osantix_sched_'+uid(), JSON.stringify(a)); } catch(e){} }
  function curTarget(){
    try { if (window.currentMode==='group' && window.currentGroupId) return { mode:'group', id:window.currentGroupId }; } catch(e){}
    try { if (currentChatWith) return { mode:'dm', id:currentChatWith }; } catch(e){}
    return null;
  }
  function scheduleAt(at){
    var mi=$('messageInput'); var text=mi?mi.value.trim():'';
    if(!text){ toast('\u0421\u043d\u0430\u0447\u0430\u043b\u0430 \u043d\u0430\u043f\u0438\u0448\u0438\u0442\u0435 \u0441\u043e\u043e\u0431\u0449\u0435\u043d\u0438\u0435'); return; }
    var tgt=curTarget(); if(!tgt){ toast('\u041e\u0442\u043a\u0440\u043e\u0439\u0442\u0435 \u0447\u0430\u0442'); return; }
    var a=schedArr(); a.push({ id:'s'+Date.now()+Math.floor(Math.random()*1000), mode:tgt.mode, tid:tgt.id, text:text, at:at });
    setSched(a);
    if(mi){ mi.value=''; try{ if(window.__clearDraft) window.__clearDraft(); }catch(e){} }
    toast('\ud83d\udd52 \u0417\u0430\u043f\u043b\u0430\u043d\u0438\u0440\u043e\u0432\u0430\u043d\u043e: '+new Date(at).toLocaleString());
    var pop=$('osxSchedPop'); if(pop) pop.remove();
    rerender();
  }
  function renderSchedList(box){
    if(!box) return;
    var a=schedArr().sort(function(p,q){return p.at-q.at;});
    if(!a.length){ box.innerHTML='<div class="osx-sp-empty">\u041d\u0435\u0442 \u0437\u0430\u043f\u043b\u0430\u043d\u0438\u0440\u043e\u0432\u0430\u043d\u043d\u044b\u0445</div>'; return; }
    box.innerHTML=a.map(function(x){ return '<div class="osx-sp-item"><span>'+new Date(x.at).toLocaleString()+' \u2014 '+escq(x.text.slice(0,22))+'</span><button data-del="'+x.id+'">\u2715</button></div>'; }).join('');
    box.querySelectorAll('button[data-del]').forEach(function(b){ b.onclick=function(){ setSched(schedArr().filter(function(y){return y.id!==b.getAttribute('data-del');})); renderSchedList(box); rerender(); }; });
  }
  function openSchedPop(anchor){
    closeStickerPop();
    var ex=$('osxSchedPop'); if(ex){ ex.remove(); return; }
    var mi=$('messageInput'); var text=mi?mi.value.trim():'';
    var pop=document.createElement('div'); pop.id='osxSchedPop'; pop.className='osx-sched-pop';
    pop.innerHTML='<div class="osx-sp-title">\ud83d\udd52 \u041e\u0442\u043b\u043e\u0436\u0438\u0442\u044c \u043e\u0442\u043f\u0440\u0430\u0432\u043a\u0443</div>'+(text?'':'<div class="osx-sp-warn">\u0421\u043d\u0430\u0447\u0430\u043b\u0430 \u043d\u0430\u043f\u0438\u0448\u0438\u0442\u0435 \u0441\u043e\u043e\u0431\u0449\u0435\u043d\u0438\u0435 \u0432 \u043f\u043e\u043b\u0435 \u0432\u0432\u043e\u0434\u0430.</div>')+'<div class="osx-sp-row"><button data-min="5">+5 \u043c\u0438\u043d</button><button data-min="30">+30 \u043c\u0438\u043d</button><button data-min="60">+1 \u0447\u0430\u0441</button></div><div class="osx-sp-row"><input type="time" id="osxSchedTime"><button id="osxSchedAt">\u0412 \u044d\u0442\u043e \u0432\u0440\u0435\u043c\u044f</button></div><div class="osx-sp-list"></div>';
    document.body.appendChild(pop); positionUp(pop, anchor);
    renderSchedList(pop.querySelector('.osx-sp-list'));
    pop.querySelectorAll('button[data-min]').forEach(function(b){ b.onclick=function(){ scheduleAt(Date.now()+parseInt(b.getAttribute('data-min'),10)*60000); }; });
    var at=$('osxSchedAt'); if(at) at.onclick=function(){ var t=$('osxSchedTime').value; if(!t){ toast('\u0412\u044b\u0431\u0435\u0440\u0438\u0442\u0435 \u0432\u0440\u0435\u043c\u044f'); return; } var p=t.split(':'); var d=new Date(); d.setHours(+p[0],+p[1],0,0); if(d.getTime()<=Date.now()) d.setDate(d.getDate()+1); scheduleAt(d.getTime()); };
  }
  var __schedBusy=false;
  function deliver(item){
    return new Promise(function(resolve){
      function __osxSchedDoSend(){ try { var mi=$('messageInput'); if(mi) mi.value=item.text; toast('\ud83d\udd52 \u041e\u0442\u043f\u0440\u0430\u0432\u043b\u044f\u044e \u0437\u0430\u043f\u043b\u0430\u043d\u0438\u0440\u043e\u0432\u0430\u043d\u043d\u043e\u0435\u2026'); var r = window.sendMessage ? window.sendMessage() : null; Promise.resolve(r).then(resolve, resolve); } catch(e){ resolve(); } }
      try {
        if (item.mode==='dm'){
          if (typeof currentChatWith!=='undefined' && currentChatWith===item.tid){ __osxSchedDoSend(); }
          else if (window.openChat){ Promise.resolve(window.openChat(item.tid)).then(function(){ setTimeout(__osxSchedDoSend,1000); }, resolve); }
          else resolve();
        } else if (item.mode==='group'){
          if (window.currentGroupId===item.tid){ __osxSchedDoSend(); }
          else if (typeof window.openGroup==='function'){ Promise.resolve(window.openGroup(item.tid)).then(function(){ setTimeout(__osxSchedDoSend,1000); }, resolve); }
          else resolve();
        } else resolve();
      } catch(e){ resolve(); }
    });
  }
  setInterval(function(){
    try {
      if (__schedBusy || !uid() || document.hidden) return;
      var a=schedArr(); if(!a.length) return;
      var now=Date.now(); var due=a.filter(function(x){return x.at<=now;}); if(!due.length) return;
      __schedBusy=true; var item=due[0];
      setSched(a.filter(function(x){return x.id!==item.id;}));
      deliver(item).then(function(){ __schedBusy=false; rerender(); }, function(){ __schedBusy=false; });
    } catch(e){ __schedBusy=false; }
  }, 8000);

  /* 3. STICKERS / GIF */
  var STICKERS=['\ud83d\ude00','\ud83d\ude02','\ud83e\udd79','\ud83d\ude0d','\ud83d\ude0e','\ud83e\udd29','\ud83e\udd73','\ud83d\ude18','\ud83d\ude2d','\ud83d\ude21','\ud83e\udd14','\ud83d\ude34','\ud83e\udd2f','\ud83e\udd72','\ud83d\ude07','\ud83e\udd1d','\ud83d\udc4d','\ud83d\udc4e','\ud83d\ude4f','\ud83d\udc4f','\ud83d\udd25','\u2764\ufe0f','\ud83d\udc94','\ud83d\udcaf','\u2728','\ud83c\udf89','\ud83d\udc40','\ud83d\udc80','\ud83c\udf1a','\u2615','\ud83c\udf55','\u26a1'];
  function customArr(){ try { return JSON.parse(LS.getItem('osantix_stickers_'+uid())||'[]'); } catch(e){ return []; } }
  function setCustom(a){ try { LS.setItem('osantix_stickers_'+uid(), JSON.stringify(a)); } catch(e){} }
  function closeStickerPop(){ var p=$('osxStickerPop'); if(p) p.remove(); }
  function sendSticker(em){ var mi=$('messageInput'); if(!mi) return; mi.value=em; try { if(window.sendMessage) window.sendMessage(); } catch(e){} }
  async function sendMediaUrl(url){
    try {
      if (window.currentMode==='group'){ var mig=$('messageInput'); if(mig){ mig.value=url; if(window.sendMessage) window.sendMessage(); } return; }
      if (typeof currentChatWith==='undefined' || !currentChatWith){ toast('\u041e\u0442\u043a\u0440\u043e\u0439\u0442\u0435 \u0447\u0430\u0442'); return; }
      var peer=currentChatWith; var chatId=[currentUser.uid,peer].sort().join('_');
      var nm='User'; try { if (typeof currentUserData!=='undefined' && currentUserData && currentUserData.displayName) nm=currentUserData.displayName; } catch(e){}
      var md={ from:currentUser.uid, to:peer, senderName:nm, read:false, timestamp:firebase.firestore.FieldValue.serverTimestamp() };
      var enc=false;
      try { var ck=await getConversationKey(peer); if(ck){ var em=await OsantixCrypto.encryptString(ck,url); md.encMedia=em.ciphertext; md.encMediaIv=em.iv; md.mediaType='image'; md.enc=true; enc=true; } } catch(e){}
      if(!enc){ md.mediaUrl=url; md.mediaType='image'; }
      await db.collection('chats').doc(chatId).collection('messages').add(md);
      await db.collection('chats').doc(chatId).set({ lastMessage:'\ud83d\uddbc\ufe0f \u0418\u0437\u043e\u0431\u0440\u0430\u0436\u0435\u043d\u0438\u0435', updatedAt:firebase.firestore.FieldValue.serverTimestamp(), participants:[currentUser.uid,peer] }, { merge:true });
      toast('\u041e\u0442\u043f\u0440\u0430\u0432\u043b\u0435\u043d\u043e');
    } catch(e){ toast('\u041d\u0435 \u0443\u0434\u0430\u043b\u043e\u0441\u044c \u043e\u0442\u043f\u0440\u0430\u0432\u0438\u0442\u044c'); }
  }
  function openStickerPop(anchor){
    var ex=$('osxStickerPop'); if(ex){ ex.remove(); return; }
    var sp=$('osxSchedPop'); if(sp) sp.remove();
    var pop=document.createElement('div'); pop.id='osxStickerPop'; pop.className='osx-sticker-pop';
    pop.innerHTML='<div class="osx-stk-tabs"><button class="active" data-tab="emoji">\u0421\u0442\u0438\u043a\u0435\u0440\u044b</button><button data-tab="custom">\u0421\u0432\u043e\u0438 / GIF</button></div><div class="osx-stk-body"></div>';
    document.body.appendChild(pop); positionUp(pop, anchor);
    var body=pop.querySelector('.osx-stk-body');
    function showEmoji(){ body.innerHTML='<div class="osx-stk-grid">'+STICKERS.map(function(e){return '<button class="osx-stk-emoji" type="button">'+e+'</button>';}).join('')+'</div>'; body.querySelectorAll('.osx-stk-emoji').forEach(function(b){ b.onclick=function(){ sendSticker(b.textContent); pop.remove(); }; }); }
    function showCustom(){ var cs=customArr(); body.innerHTML='<div class="osx-stk-grid">'+cs.map(function(u,i){return '<div class="osx-stk-cust"><img src="'+escq(u)+'" loading="lazy"><button class="osx-stk-cdel" type="button" data-i="'+i+'">\u2715</button></div>';}).join('')+'</div><div class="osx-stk-add"><input type="text" id="osxStkUrl" placeholder="\u0421\u0441\u044b\u043b\u043a\u0430 \u043d\u0430 \u043a\u0430\u0440\u0442\u0438\u043d\u043a\u0443/GIF\u2026"><button id="osxStkAdd" type="button">\uff0b</button></div><div class="osx-stk-hint">\u041f\u0440\u044f\u043c\u0430\u044f \u0441\u0441\u044b\u043b\u043a\u0430 .gif/.png/.jpg \u2014 \u043a\u043b\u0438\u043a \u043e\u0442\u043f\u0440\u0430\u0432\u043b\u044f\u0435\u0442</div>'; body.querySelectorAll('.osx-stk-cust img').forEach(function(img){ img.onclick=function(){ sendMediaUrl(img.getAttribute('src')); pop.remove(); }; }); body.querySelectorAll('.osx-stk-cdel').forEach(function(b){ b.onclick=function(ev){ ev.stopPropagation(); var cs2=customArr(); cs2.splice(+b.getAttribute('data-i'),1); setCustom(cs2); showCustom(); }; }); var add=$('osxStkAdd'); if(add) add.onclick=function(){ var u=($('osxStkUrl').value||'').trim(); if(!/^https?:\/\//i.test(u)){ toast('\u041d\u0443\u0436\u043d\u0430 \u0441\u0441\u044b\u043b\u043a\u0430 http(s)'); return; } var cs2=customArr(); cs2.unshift(u); setCustom(cs2.slice(0,40)); showCustom(); }; }
    pop.querySelectorAll('.osx-stk-tabs button').forEach(function(t){ t.onclick=function(){ pop.querySelectorAll('.osx-stk-tabs button').forEach(function(x){x.classList.remove('active');}); t.classList.add('active'); if(t.getAttribute('data-tab')==='emoji') showEmoji(); else showCustom(); }; });
    showEmoji();
  }

  /* positioning + buttons */
  function positionUp(pop, anchor){ var r=anchor.getBoundingClientRect(); pop.style.position='fixed'; pop.style.bottom=(window.innerHeight-r.top+8)+'px'; pop.style.left=Math.max(8, Math.min(r.left-80, window.innerWidth-300))+'px'; pop.style.zIndex=10000; }
  function injectButtons(){
    var row=document.querySelector('.input-row'); if(!row || $('osxStickerBtn')) return;
    var emoji=$('emojiBtn'), sb=$('sendBtn');
    var stk=document.createElement('button'); stk.id='osxStickerBtn'; stk.type='button'; stk.className='icon-btn'; stk.title='\u0421\u0442\u0438\u043a\u0435\u0440\u044b \u0438 GIF'; stk.textContent='\ud83c\udfb4'; stk.onclick=function(e){ e.stopPropagation(); openStickerPop(stk); };
    var sch=document.createElement('button'); sch.id='osxSchedBtn'; sch.type='button'; sch.className='icon-btn'; sch.title='\u041e\u0442\u043b\u043e\u0436\u0438\u0442\u044c \u043e\u0442\u043f\u0440\u0430\u0432\u043a\u0443'; sch.textContent='\ud83d\udd52'; sch.onclick=function(e){ e.stopPropagation(); openSchedPop(sch); };
    if(emoji && emoji.parentNode) emoji.parentNode.insertBefore(stk, emoji.nextSibling); else row.insertBefore(stk, row.firstChild);
    if(sb && sb.parentNode) sb.parentNode.insertBefore(sch, sb); else row.appendChild(sch);
  }

  /* folder tabs always visible */
  window.__renderFolderTabs = function(){
    try {
      var el=$('folderTabs'); if(!el) return;
      var fs = (window.__getFolders ? window.__getFolders() : []);
      el.style.display='flex';
      var html='<div class="folder-tab'+(!window.__activeFolder?' active':'')+'" data-fid="">\u0412\u0441\u0435</div>';
      html+=fs.map(function(f){ return '<div class="folder-tab'+(window.__activeFolder===f.id?' active':'')+'" data-fid="'+f.id+'">'+escq(f.name)+' '+((f.pids||[]).length)+'</div>'; }).join('');
      html+='<div class="folder-tab osx-folder-add" data-add="1" title="\u0421\u043e\u0437\u0434\u0430\u0442\u044c \u043f\u0430\u043f\u043a\u0443">\uff0b</div>';
      el.innerHTML=html;
      if(!el.dataset.bound2){ el.dataset.bound2='1'; el.addEventListener('click', function(e){ var add=e.target.closest('.osx-folder-add'); if(add){ if(window.__newFolder) window.__newFolder(); return; } var t=e.target.closest('.folder-tab'); if(!t) return; window.__activeFolder=t.getAttribute('data-fid')||null; rerender(); }); }
    } catch(e){}
  };

  /* outside click / escape */
  document.addEventListener('click', function(e){
    var t=e.target;
    if(!(t.closest && (t.closest('#osxStickerPop')||t.closest('#osxStickerBtn')))) closeStickerPop();
    if(!(t.closest && (t.closest('#osxSchedPop')||t.closest('#osxSchedBtn')))){ var sp=$('osxSchedPop'); if(sp) sp.remove(); }
  });
  document.addEventListener('keydown', function(e){ if(e.key==='Escape'){ closeMini(); closeStickerPop(); var sp=$('osxSchedPop'); if(sp) sp.remove(); } });

  /* init */
  function init(){ injectButtons(); try { if(window.__renderFolderTabs && uid()) window.__renderFolderTabs(); } catch(e){} }
  if(document.readyState!=='loading') init(); else document.addEventListener('DOMContentLoaded', init);
  var _t=0, _iv=setInterval(function(){ _t++; injectButtons(); if($('osxStickerBtn')||_t>60){ clearInterval(_iv); } }, 500);
})();
