/* OSANTIX · Расширения 2: масштаб, звук, авто-тема, Ctrl+K, экспорт/импорт настроек
   Модуль выделен из основного скрипта без изменения логики. */
(function osantixExtensions2(){
  'use strict';
  if (window.__osxExt2Loaded) return; window.__osxExt2Loaded = true;

  var LS = window.localStorage;
  function uid(){ try { return (window.currentUser && currentUser.uid) || ''; } catch(e){ return ''; } }
  function toast(m, ok){ try { if (typeof showToast === 'function') return showToast(m, ok); } catch(e){} try { console.log('[osx]', m); } catch(e){} }
  function esc(s){ try { if (typeof escapeHtml === 'function') return escapeHtml(String(s)); } catch(e){} return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
  function $(id){ return document.getElementById(id); }
  function onReady(fn){ if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn); else setTimeout(fn, 0); }

  var ZOOM_KEY = 'osx_zoom';
  function applyZoom(v){ try { document.body.style.zoom = (v||100)/100; } catch(e){} }
  function loadZoom(){ var v = parseInt(LS.getItem(ZOOM_KEY)||'100',10); if(isNaN(v)) v=100; applyZoom(v); return v; }
  function setZoom(v){ v=parseInt(v,10)||100; if(v<70)v=70; if(v>150)v=150; LS.setItem(ZOOM_KEY,String(v)); applyZoom(v); }

  var SOUND_KEY = 'osx_sound';
  var audioCtx = null, lastTitleCount = 0, soundPoll = null;
  function soundEnabled(){ return LS.getItem(SOUND_KEY) === '1'; }
  function setSound(on){ LS.setItem(SOUND_KEY, on ? '1' : '0'); if(on) ensureAudio(); }
  function ensureAudio(){ try { if(!audioCtx){ var AC = window.AudioContext || window.webkitAudioContext; if(AC) audioCtx = new AC(); } if(audioCtx && audioCtx.state === 'suspended') audioCtx.resume(); } catch(e){} }
  function beep(){ try { ensureAudio(); if(!audioCtx) return; var t = audioCtx.currentTime; var o = audioCtx.createOscillator(); var g = audioCtx.createGain(); o.type='sine'; o.frequency.setValueAtTime(880,t); o.frequency.setValueAtTime(660,t+0.09); g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(0.25,t+0.02); g.gain.exponentialRampToValueAtTime(0.0001,t+0.32); o.connect(g); g.connect(audioCtx.destination); o.start(t); o.stop(t+0.34); } catch(e){} }
  function readTitleCount(){ try { var m = (document.title||'').match(/^\((\d+)\)/); return m ? parseInt(m[1],10) : 0; } catch(e){ return 0; } }
  function startSoundWatch(){ if(soundPoll) return; lastTitleCount = readTitleCount(); soundPoll = setInterval(function(){ try { var c = readTitleCount(); if(soundEnabled() && c > lastTitleCount){ beep(); } lastTitleCount = c; } catch(e){} }, 2000); }
  
  document.addEventListener('click', function once(){ if(soundEnabled()) ensureAudio(); }, true);

  var AT_KEY = 'osx_autotheme';
  function atCfg(){ try { return JSON.parse(LS.getItem(AT_KEY)||'null') || { on:false, light:'07:00', dark:'21:00' }; } catch(e){ return { on:false, light:'07:00', dark:'21:00' }; } }
  function atSave(c){ LS.setItem(AT_KEY, JSON.stringify(c)); }
  function applyTheme(name){ try { if(typeof setTheme === 'function'){ setTheme(name); return; } } catch(e){} try { document.documentElement.setAttribute('data-theme', name); LS.setItem('osantix-theme', name); } catch(e){} }
  function toMin(hhmm){ var p=(hhmm||'00:00').split(':'); return (parseInt(p[0],10)||0)*60 + (parseInt(p[1],10)||0); }
  function autoThemeTick(){ var c = atCfg(); if(!c.on) return; var now = new Date(); var cur = now.getHours()*60 + now.getMinutes(); var l = toMin(c.light), d = toMin(c.dark); var isDay; if(l < d){ isDay = (cur >= l && cur < d); } else { isDay = !(cur >= d && cur < l); } applyTheme(isDay ? 'light' : 'dark'); }
  var atPoll = null;
  function startAutoTheme(){ if(atPoll) clearInterval(atPoll); autoThemeTick(); atPoll = setInterval(autoThemeTick, 60000); }

  var swSel = 0, swItems = [];
  function buildSwitcher(){ if($('osxSwitcher')) return; var ov = document.createElement('div'); ov.id='osxSwitcher'; ov.className='modal'; ov.innerHTML = '<div class="modal-content" style="max-width:520px;width:92%;">'
      + '<div class="modal-header"><h3 style="margin:0;">\u26a1 \u0411\u044b\u0441\u0442\u0440\u044b\u0439 \u043f\u0435\u0440\u0435\u0445\u043e\u0434</h3><button class="icon-btn" id="osxSwitcherClose">\u2715</button></div>'
      + '<div style="padding:12px 16px;"><input id="osxSwitcherInput" type="text" placeholder="\u041d\u0430\u0447\u043d\u0438\u0442\u0435 \u0432\u0432\u043e\u0434\u0438\u0442\u044c \u0438\u043c\u044f \u0447\u0430\u0442\u0430 \u0438\u043b\u0438 \u0433\u0440\u0443\u043f\u043f\u044b\u2026" autocomplete="off" style="width:100%;padding:11px 13px;border-radius:10px;border:1px solid var(--border);background:var(--bg-secondary);color:var(--text-primary);font-size:15px;outline:none;"></div>'
      + '<div id="osxSwitcherList" style="max-height:50vh;overflow:auto;padding:0 8px 12px;"></div>'
      + '<div style="padding:8px 16px;border-top:1px solid var(--border);font-size:11px;color:var(--text-secondary);">\u2191\u2193 \u2014 \u0432\u044b\u0431\u043e\u0440 \u00b7 Enter \u2014 \u043e\u0442\u043a\u0440\u044b\u0442\u044c \u00b7 Esc \u2014 \u0437\u0430\u043a\u0440\u044b\u0442\u044c</div>'
      + '</div>';
    document.body.appendChild(ov);
    ov.addEventListener('click', function(e){ if(e.target === ov) closeSwitcher(); });
    $('osxSwitcherClose').addEventListener('click', closeSwitcher);
    var inp = $('osxSwitcherInput');
    inp.addEventListener('input', renderSwitcher);
    inp.addEventListener('keydown', function(e){ if(e.key==='ArrowDown'){ e.preventDefault(); moveSel(1); } else if(e.key==='ArrowUp'){ e.preventDefault(); moveSel(-1); } else if(e.key==='Enter'){ e.preventDefault(); activateSel(); } });
  }
  function gatherEntries(){ var out=[]; var seen=[]; ['chatsList','groupsList'].forEach(function(cid){ var c=$(cid); if(!c) return; var items=c.querySelectorAll('.chat-item'); if(!items.length) items=c.querySelectorAll('[data-chat-id]'); for(var i=0;i<items.length;i++){ var el=items[i]; if(seen.indexOf(el)>=0) continue; seen.push(el); var t=(el.textContent||'').replace(/\s+/g,' ').trim(); if(t.length>60) t=t.slice(0,60)+'\u2026'; out.push({ label:t||'(\u0431\u0435\u0437 \u0438\u043c\u0435\u043d\u0438)', el:el, group:(cid==='groupsList') }); } }); return out; }
  function renderSwitcher(){ var q=($('osxSwitcherInput').value||'').toLowerCase().trim(); var all=gatherEntries(); swItems = q ? all.filter(function(e){ return e.label.toLowerCase().indexOf(q)>=0; }) : all; if(swSel>=swItems.length) swSel=0; var list=$('osxSwitcherList'); if(!swItems.length){ list.innerHTML='<div style="padding:18px;text-align:center;color:var(--text-secondary);">\u041d\u0438\u0447\u0435\u0433\u043e \u043d\u0435 \u043d\u0430\u0439\u0434\u0435\u043d\u043e</div>'; return; } var html=''; for(var i=0;i<swItems.length;i++){ var e=swItems[i]; var ic=e.group?'\ud83d\udc65':'\ud83d\udcac'; html+='<div class="osx-sw-row" data-i="'+i+'" style="display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:9px;cursor:pointer;'+(i===swSel?'background:var(--bg-hover,rgba(127,127,127,.15));':'')+'"><span>'+ic+'</span><span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">'+esc(e.label)+'</span></div>'; } list.innerHTML=html; var rows=list.querySelectorAll('.osx-sw-row'); for(var j=0;j<rows.length;j++){ (function(r){ r.addEventListener('mouseenter', function(){ swSel=parseInt(r.getAttribute('data-i'),10); paintSel(); }); r.addEventListener('click', function(){ swSel=parseInt(r.getAttribute('data-i'),10); activateSel(); }); })(rows[j]); } }
  function paintSel(){ var rows=document.querySelectorAll('#osxSwitcherList .osx-sw-row'); for(var i=0;i<rows.length;i++){ rows[i].style.background = (i===swSel)?'var(--bg-hover,rgba(127,127,127,.15))':''; } }
  function moveSel(d){ if(!swItems.length) return; swSel=(swSel+d+swItems.length)%swItems.length; paintSel(); var rows=document.querySelectorAll('#osxSwitcherList .osx-sw-row'); if(rows[swSel]) rows[swSel].scrollIntoView({block:'nearest'}); }
  function activateSel(){ var e=swItems[swSel]; if(!e) return; closeSwitcher(); try { e.el.click(); } catch(err){} }
  function openSwitcher(){ buildSwitcher(); var m=$('osxSwitcher'); m.classList.add('active'); swSel=0; var inp=$('osxSwitcherInput'); inp.value=''; renderSwitcher(); setTimeout(function(){ inp.focus(); }, 30); }
  function closeSwitcher(){ var m=$('osxSwitcher'); if(m) m.classList.remove('active'); }
  window.osxOpenSwitcher = openSwitcher;
  document.addEventListener('keydown', function(e){ if((e.ctrlKey||e.metaKey) && (e.key==='k'||e.key==='K')){ e.preventDefault(); var m=$('osxSwitcher'); if(m && m.classList.contains('active')) closeSwitcher(); else openSwitcher(); } }, true);

  function markAllRead(){ var n=0; ['chatsList','groupsList'].forEach(function(cid){ var c=$(cid); if(!c) return; var items=c.querySelectorAll('[data-chat-id]'); for(var i=0;i<items.length;i++){ var id=items[i].getAttribute('data-chat-id'); try { if(typeof window.__markChatSeen==='function' && id){ window.__markChatSeen(id); n++; } } catch(e){} } var badges=c.querySelectorAll('.chat-unread-badge'); for(var b=0;b<badges.length;b++){ badges[b].style.display='none'; } }); try { document.title = (document.title||'').replace(/^\(\d+\)\s*/, ''); } catch(e){} toast(n? ('\u041e\u0442\u043c\u0435\u0447\u0435\u043d\u043e \u043f\u0440\u043e\u0447\u0438\u0442\u0430\u043d\u043d\u044b\u043c\u0438: '+n) : '\u0412\u0441\u0451 \u0443\u0436\u0435 \u043f\u0440\u043e\u0447\u0438\u0442\u0430\u043d\u043e', true); }

  function collectSettings(){ var o={}; try { for(var i=0;i<LS.length;i++){ var k=LS.key(i); if(!k) continue; if(k.indexOf('osantix')===0 || k.indexOf('osx_')===0){ o[k]=LS.getItem(k); } } } catch(e){} return o; }
  function exportSettings(){ try { var data={ app:'OSANTIX', kind:'settings-backup', version:(window.APP_VERSION||'beta 0.2'), exportedAt:new Date().toISOString(), settings:collectSettings() }; var blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}); var a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='osantix-settings-'+(uid()||'me')+'.json'; document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 1500); toast('\u041d\u0430\u0441\u0442\u0440\u043e\u0439\u043a\u0438 \u044d\u043a\u0441\u043f\u043e\u0440\u0442\u0438\u0440\u043e\u0432\u0430\u043d\u044b', true); } catch(e){ toast('\u041e\u0448\u0438\u0431\u043a\u0430 \u044d\u043a\u0441\u043f\u043e\u0440\u0442\u0430', false); } }
  function importSettings(file){ var r=new FileReader(); r.onload=function(){ try { var d=JSON.parse(r.result); var s=d&&d.settings?d.settings:d; if(!s||typeof s!=='object') throw new Error('bad'); var n=0; Object.keys(s).forEach(function(k){ if(k.indexOf('osantix')===0 || k.indexOf('osx_')===0){ LS.setItem(k, s[k]); n++; } }); toast('\u0418\u043c\u043f\u043e\u0440\u0442\u0438\u0440\u043e\u0432\u0430\u043d\u043e \u043d\u0430\u0441\u0442\u0440\u043e\u0435\u043a: '+n+'. \u041f\u0435\u0440\u0435\u0437\u0430\u0433\u0440\u0443\u0437\u043a\u0430\u2026', true); setTimeout(function(){ location.reload(); }, 900); } catch(e){ toast('\u041d\u0435 \u0443\u0434\u0430\u043b\u043e\u0441\u044c \u043f\u0440\u043e\u0447\u0438\u0442\u0430\u0442\u044c \u0444\u0430\u0439\u043b \u043d\u0430\u0441\u0442\u0440\u043e\u0435\u043a', false); } }; r.readAsText(file); }

  function lsListLen(prefix){ try { var raw=LS.getItem(prefix+uid()); if(!raw) return 0; var v=JSON.parse(raw); return Array.isArray(v)?v.length:(v&&typeof v==='object'?Object.keys(v).length:0); } catch(e){ return 0; } }
  function statsHtml(){ var chats=($('chatsList')?$('chatsList').querySelectorAll('[data-chat-id]').length:0); var groups=($('groupsList')?$('groupsList').querySelectorAll('[data-chat-id]').length:0); var pinned=lsListLen('osantix_pinned_'); var saved=lsListLen('osantix_saved_'); var blocked=lsListLen('osantix_blocked_'); var muted=lsListLen('osantix_muted_'); function cell(l,v){ return '<div style="flex:1;min-width:84px;text-align:center;padding:8px;background:var(--bg-secondary);border-radius:9px;"><div style="font-size:18px;font-weight:700;color:var(--accent);">'+v+'</div><div style="font-size:11px;color:var(--text-secondary);">'+l+'</div></div>'; } return '<div style="display:flex;flex-wrap:wrap;gap:8px;">'+cell('\u0427\u0430\u0442\u044b',chats)+cell('\u0413\u0440\u0443\u043f\u043f\u044b',groups)+cell('\u0417\u0430\u043a\u0440\u0435\u043f.',pinned)+cell('\u0421\u043e\u0445\u0440.',saved)+cell('\u0411\u0435\u0437 \u0437\u0432\u0443\u043a\u0430',muted)+cell('\u0411\u043b\u043e\u043a',blocked)+'</div>'; }

  function injectSettings(){ var modal=$('settingsModal'); if(!modal || $('osxSettingsSection2')) return; var footer=modal.querySelector('.modal-footer'); var sec=document.createElement('div'); sec.id='osxSettingsSection2'; sec.style.cssText='padding:14px 0;border-top:1px solid var(--border);margin-top:6px;'; var z=loadZoom(); var at=atCfg(); sec.innerHTML=''
      + '<h4 style="margin:0 0 12px;font-size:15px;display:flex;align-items:center;gap:8px;">\ud83d\udce6 \u0414\u0430\u043d\u043d\u044b\u0435</h4>'
      + '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px;"><label style="font-size:13px;">\ud83d\udd0d \u041c\u0430\u0441\u0448\u0442\u0430\u0431 \u0438\u043d\u0442\u0435\u0440\u0444\u0435\u0439\u0441\u0430</label><select id="osxZoomSel" style="padding:7px 10px;border-radius:8px;background:var(--bg-secondary);color:var(--text-primary);border:1px solid var(--border);"><option value="80">80%</option><option value="90">90%</option><option value="100">100%</option><option value="110">110%</option><option value="125">125%</option><option value="140">140%</option></select></div>'
      + '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px;"><label style="font-size:13px;">\ud83d\udd0a \u0417\u0432\u0443\u043a \u043f\u0440\u0438 \u043d\u043e\u0432\u043e\u043c \u0441\u043e\u043e\u0431\u0449\u0435\u043d\u0438\u0438</label><input type="checkbox" id="osxSoundChk" style="width:18px;height:18px;"></div>'
      + '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px;"><label style="font-size:13px;">\ud83c\udf17 \u0410\u0432\u0442\u043e-\u0442\u0435\u043c\u0430 \u043f\u043e \u0440\u0430\u0441\u043f\u0438\u0441\u0430\u043d\u0438\u044e</label><input type="checkbox" id="osxAutoThemeChk" style="width:18px;height:18px;"></div>'
      + '<div id="osxAutoThemeTimes" style="display:flex;gap:10px;margin-bottom:12px;font-size:12px;color:var(--text-secondary);align-items:center;"><span>\u2600\ufe0f \u0421\u0432\u0435\u0442\u043b\u0430\u044f \u0441</span><input type="time" id="osxLightTime" style="padding:5px;border-radius:7px;background:var(--bg-secondary);color:var(--text-primary);border:1px solid var(--border);"><span>\ud83c\udf19 \u0422\u0451\u043c\u043d\u0430\u044f \u0441</span><input type="time" id="osxDarkTime" style="padding:5px;border-radius:7px;background:var(--bg-secondary);color:var(--text-primary);border:1px solid var(--border);"></div>'
      + '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px;"><button id="osxMarkAllBtn" class="btn-secondary" style="flex:1;min-width:150px;">\u2705 \u041f\u0440\u043e\u0447\u0438\u0442\u0430\u0442\u044c \u0432\u0441\u0451</button><button id="osxSwitcherBtn" class="btn-secondary" style="flex:1;min-width:150px;">\u26a1 \u0411\u044b\u0441\u0442\u0440\u044b\u0439 \u043f\u0435\u0440\u0435\u0445\u043e\u0434 (Ctrl+K)</button></div>'
      + '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px;"><button id="osxExportSettingsBtn" class="btn-secondary" style="flex:1;min-width:150px;">\ud83d\udcbe \u042d\u043a\u0441\u043f\u043e\u0440\u0442 \u043d\u0430\u0441\u0442\u0440\u043e\u0435\u043a</button><button id="osxImportSettingsBtn" class="btn-secondary" style="flex:1;min-width:150px;">\ud83d\udcc2 \u0418\u043c\u043f\u043e\u0440\u0442 \u043d\u0430\u0441\u0442\u0440\u043e\u0435\u043a</button><input type="file" id="osxImportSettingsFile" accept="application/json" style="display:none;"></div>'
      + '<div style="font-size:12px;color:var(--text-secondary);margin:14px 0 6px;">\ud83d\udcca \u0421\u0442\u0430\u0442\u0438\u0441\u0442\u0438\u043a\u0430</div><div id="osxStatsBox">'+statsHtml()+'</div>'
      + '<div style="font-size:12px;color:var(--text-secondary);margin:14px 0 6px;">\ud83e\uddf9 \u041e\u0431\u0441\u043b\u0443\u0436\u0438\u0432\u0430\u043d\u0438\u0435</div><button id="osxClearCacheBtn" class="btn-secondary" style="width:100%;">\ud83e\uddf9 \u041e\u0447\u0438\u0441\u0442\u0438\u0442\u044c \u043a\u044d\u0448 \u0438 \u043e\u0431\u043d\u043e\u0432\u0438\u0442\u044c</button>';
    if(footer && footer.parentNode){ footer.parentNode.insertBefore(sec, footer); } else { modal.appendChild(sec); }
    
    var zs=$('osxZoomSel'); zs.value=String(z); zs.addEventListener('change', function(){ setZoom(zs.value); });
    
    var sc=$('osxSoundChk'); sc.checked=soundEnabled(); sc.addEventListener('change', function(){ setSound(sc.checked); if(sc.checked){ ensureAudio(); beep(); } });
    
    var ac=$('osxAutoThemeChk'); ac.checked=!!at.on; var lt=$('osxLightTime'); var dt=$('osxDarkTime'); lt.value=at.light||'07:00'; dt.value=at.dark||'21:00'; var times=$('osxAutoThemeTimes'); times.style.opacity=at.on?'1':'0.5';
    function saveAt(){ var c={ on:ac.checked, light:lt.value||'07:00', dark:dt.value||'21:00' }; atSave(c); times.style.opacity=c.on?'1':'0.5'; if(c.on) startAutoTheme(); }
    ac.addEventListener('change', saveAt); lt.addEventListener('change', saveAt); dt.addEventListener('change', saveAt);
    
    $('osxMarkAllBtn').addEventListener('click', markAllRead);
    $('osxSwitcherBtn').addEventListener('click', function(){ try { var sm=$('settingsModal'); if(sm) sm.classList.remove('active'); } catch(e){} openSwitcher(); });
    $('osxExportSettingsBtn').addEventListener('click', exportSettings);
    $('osxImportSettingsBtn').addEventListener('click', function(){ $('osxImportSettingsFile').click(); });
    $('osxImportSettingsFile').addEventListener('change', function(e){ if(e.target.files && e.target.files[0]) importSettings(e.target.files[0]); });
    var __cc=$('osxClearCacheBtn'); if(__cc) __cc.addEventListener('click', function(){ if(!confirm('\u041e\u0447\u0438\u0441\u0442\u0438\u0442\u044c \u043a\u044d\u0448 \u0438 \u043f\u0435\u0440\u0435\u0437\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u044c?')) return; try{ if('caches' in window){ caches.keys().then(function(ks){ ks.forEach(function(k){ caches.delete(k); }); }); } }catch(e){} try{ if(navigator.serviceWorker){ navigator.serviceWorker.getRegistrations().then(function(rs){ rs.forEach(function(r){ r.update(); }); }); } }catch(e){} setTimeout(function(){ location.reload(); }, 500); });
  }

  function watchSettingsOpen(){ var modal=$('settingsModal'); if(!modal) return; var mo=new MutationObserver(function(){ if(modal.classList.contains('active')){ injectSettings(); var box=$('osxStatsBox'); if(box) box.innerHTML=statsHtml(); } }); mo.observe(modal, { attributes:true, attributeFilter:['class'] }); }

  onReady(function(){
    try { loadZoom(); } catch(e){}
    try { startSoundWatch(); } catch(e){}
    try { startAutoTheme(); } catch(e){}
    try { injectSettings(); } catch(e){}
    try { watchSettingsOpen(); } catch(e){}
    try { console.log('\u2705 OSANTIX \u0440\u0430\u0441\u0448\u0438\u0440\u0435\u043d\u0438\u044f beta 0.2 \u0437\u0430\u0433\u0440\u0443\u0436\u0435\u043d\u044b'); } catch(e){}
  });
})();
