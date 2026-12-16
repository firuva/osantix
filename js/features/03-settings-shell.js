/* OSANTIX · Каркас настроек: вкладки-панели, шрифт, стиль, сессии, аккаунт
   Фича-модуль (блок патча). */
(function(){
  if(window.__osxDiscordSettings) return; window.__osxDiscordSettings=true;
  function $(id){ return document.getElementById(id); }
  function el(t,c,h){ var e=document.createElement(t); if(c) e.className=c; if(h!=null) e.innerHTML=h; return e; }
  var FONTS=[
    ['\u0421\u0438\u0441\u0442\u0435\u043c\u043d\u044b\u0439','system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'],
    ['Inter','Inter, system-ui, sans-serif'],
    ['\u041e\u043a\u0440\u0443\u0433\u043b\u0451\u043d\u043d\u044b\u0439','ui-rounded, "SF Pro Rounded", "Segoe UI", system-ui, sans-serif'],
    ['\u041a\u043b\u0430\u0441\u0441\u0438\u0447\u0435\u0441\u043a\u0438\u0439','Georgia, "Times New Roman", serif'],
    ['\u041c\u043e\u043d\u043e\u0448\u0438\u0440\u0438\u043d\u043d\u044b\u0439','"JetBrains Mono", Consolas, "Courier New", monospace']
  ];
  function applyFont(v){ try{ document.body.style.fontFamily=v||''; }catch(e){} }
  function applyStyle(v){ try{ document.body.classList.toggle('osx-square', v==='square'); }catch(e){} }
  try{ var f0=localStorage.getItem('osx_font'); if(f0) applyFont(f0); var s0=localStorage.getItem('osx_style'); if(s0) applyStyle(s0); }catch(e){}
  var CATS=[
    {id:'appearance',icon:'\uD83C\uDFA8',name:'\u0412\u043d\u0435\u0448\u043d\u0438\u0439 \u0432\u0438\u0434',kw:['\u0442\u0435\u043c','\u0441\u0442\u0438\u043b','\u0446\u0432\u0435\u0442','\u0448\u0440\u0438\u0444\u0442','\u0432\u0438\u0434','\u043f\u043b\u043e\u0442\u043d','\u0430\u043a\u0446\u0435\u043d\u0442','\u043c\u0430\u0441\u0448\u0442','\u043e\u0444\u043e\u0440\u043c\u043b','\u043a\u043e\u043c\u043f\u0430\u043a\u0442']},
    {id:'privacy',icon:'\uD83D\uDD12',name:'\u041f\u0440\u0438\u0432\u0430\u0442\u043d\u043e\u0441\u0442\u044c',kw:['pin','\u043f\u0438\u043d','\u0431\u043b\u043e\u043a\u0438\u0440','\u043d\u0435\u0432\u0438\u0434\u0438\u043c','\u043f\u0440\u0438\u0432\u0430\u0442','\u0437\u0430\u0431\u043b\u043e\u043a','\u043a\u043b\u044e\u0447','\u0448\u0438\u0444\u0440','e2ee','\u0431\u0435\u0437\u043e\u043f\u0430\u0441','\u0441\u0442\u0430\u0442\u0443\u0441']},
    {id:'notif',icon:'\uD83D\uDD14',name:'\u0423\u0432\u0435\u0434\u043e\u043c\u043b\u0435\u043d\u0438\u044f',kw:['\u0443\u0432\u0435\u0434\u043e\u043c\u043b','\u0437\u0432\u0443\u043a']},
    {id:'data',icon:'\uD83D\uDCBE',name:'\u0414\u0430\u043d\u043d\u044b\u0435',kw:['\u044d\u043a\u0441\u043f\u043e\u0440\u0442','\u0438\u043c\u043f\u043e\u0440\u0442','\u0440\u0435\u0437\u0435\u0440\u0432','\u0434\u0430\u043d\u043d\u044b','\u043e\u0447\u0438\u0441\u0442','\u0447\u0435\u0440\u043d\u043e\u0432\u0438\u043a','\u043a\u044d\u0448','\u043a\u043e\u043f\u0438']},
    {id:'profile',icon:'\uD83D\uDC64',name:'\u041f\u0440\u043e\u0444\u0438\u043b\u044c',kw:[]},
    {id:'account',icon:'\uD83D\uDEaA',name:'\u0410\u043a\u043a\u0430\u0443\u043d\u0442',kw:[]},
    {id:'sessions',icon:'💻',name:'Устройства',kw:['устройств','сесс','session','device']},
    {id:'other',icon:'\u2699\uFE0F',name:'\u041f\u0440\u043e\u0447\u0435\u0435',kw:[]}
  ];
  function catOf(g){ if(g.id==='osxSettingsSection2') return 'data'; var t=(g.textContent||'').toLowerCase(); for(var i=0;i<CATS.length;i++){ var c=CATS[i]; if(!c.kw.length) continue; for(var j=0;j<c.kw.length;j++){ if(t.indexOf(c.kw[j])>=0) return c.id; } } return 'other'; }
  function markFont(row,v){ var nv=String(v).replace(/['"\s]/g,''); [].slice.call(row.children).forEach(function(b){ b.classList.toggle('osx-on', (b.getAttribute('data-ff')||'').replace(/['"\s]/g,'')===nv); }); }
  function markStyle(row,v){ [].slice.call(row.children).forEach(function(b){ b.classList.toggle('osx-on', b.getAttribute('data-v')===v); }); }
  function closeSet(){ var m=$('settingsModal'); if(m) m.classList.remove('active'); }
  function tabify(){
    if(tabify._busy) return; tabify._busy=true; try{
    var mc=document.querySelector('#settingsModal .modal-content'); if(!mc) return;
    var foot=mc.querySelector('.modal-footer');
    var wrap=mc.querySelector('.osx-set-wrap');
    if(!wrap){ wrap=el('div','osx-set-wrap'); var nav0=el('div','osx-set-nav'); var bd0=el('div','osx-set-body'); wrap.appendChild(nav0); wrap.appendChild(bd0); if(foot) mc.insertBefore(wrap,foot); else mc.appendChild(wrap); mc._nav=nav0; mc._bd=bd0; mc._panels={}; }
    var nav=mc._nav, bd=mc._bd, panels=mc._panels;
    function select(id){ Object.keys(panels).forEach(function(k){ panels[k].classList.toggle('active', k===id); }); [].slice.call(nav.children).forEach(function(b){ b.classList.toggle('active', b.getAttribute('data-cat')===id); }); }
    mc._select=select;
    function panelFor(id){ if(panels[id]) return panels[id]; var meta=null; for(var i=0;i<CATS.length;i++) if(CATS[i].id===id) meta=CATS[i]; if(!meta) meta={icon:'\u2699\uFE0F',name:id}; var pa=el('div','osx-set-panel'); pa.setAttribute('data-cat',id); bd.appendChild(pa); panels[id]=pa; var btn=el('button',null,'<span style="width:20px;text-align:center;">'+meta.icon+'</span> '+meta.name); btn.setAttribute('data-cat',id); btn.onclick=function(){ select(id); }; nav.appendChild(btn); return pa; }
    var ext=mc.querySelector('#extSettingsBlock'); if(ext && ext.parentNode===mc){ while(ext.firstChild){ mc.insertBefore(ext.firstChild, ext); } ext.parentNode.removeChild(ext); }
    var groups=[].slice.call(mc.children).filter(function(c){ if(c===wrap||c===foot) return false; var t=c.tagName; if(t==='H2'||t==='SCRIPT'||t==='STYLE'||t==='LINK') return false; if(c.classList && (c.classList.contains('osx-x') || c.classList.contains('osx-tgsh'))) return false; return true; });
    groups.forEach(function(g){ panelFor(catOf(g)).appendChild(g); });
    var ap=panelFor('appearance');
    if(!ap.querySelector('.osx-font-grp')){
      var fg=el('div','form-group osx-font-grp','<label>\u0428\u0440\u0438\u0444\u0442 \u0438\u043d\u0442\u0435\u0440\u0444\u0435\u0439\u0441\u0430</label>');
      var frow=el('div'); frow.style.cssText='display:flex;flex-wrap:wrap;gap:6px;';
      FONTS.forEach(function(fo){ var b=el('button','small-btn',fo[0]); b.style.fontFamily=fo[1]; b.setAttribute('data-ff',fo[1]); b.onclick=function(){ applyFont(fo[1]); try{localStorage.setItem('osx_font',fo[1]);}catch(e){} markFont(frow,fo[1]); }; frow.appendChild(b); });
      fg.appendChild(frow); ap.insertBefore(fg, ap.firstChild);
      var cf=''; try{cf=localStorage.getItem('osx_font')||'';}catch(e){} markFont(frow,cf);
      var sg=el('div','form-group osx-style-grp','<label>\u0421\u0442\u0438\u043b\u044c \u0438\u043d\u0442\u0435\u0440\u0444\u0435\u0439\u0441\u0430</label>');
      var srow=el('div'); srow.style.cssText='display:flex;gap:6px;flex-wrap:wrap;';
      [['rounded','\u0421\u043a\u0440\u0443\u0433\u043b\u0451\u043d\u043d\u044b\u0439'],['square','\u0421\u0442\u0440\u043e\u0433\u0438\u0439']].forEach(function(so){ var b=el('button','small-btn',so[1]); b.setAttribute('data-v',so[0]); b.onclick=function(){ applyStyle(so[0]); try{localStorage.setItem('osx_style',so[0]);}catch(e){} markStyle(srow,so[0]); }; srow.appendChild(b); });
      sg.appendChild(srow); ap.insertBefore(sg, fg.nextSibling);
      var cs='rounded'; try{cs=localStorage.getItem('osx_style')||'rounded';}catch(e){} markStyle(srow,cs);
    }
    var nt=panelFor('notif');
    if(!nt.querySelector('.osx-notif-grp')){
      var ng=el('div','form-group osx-notif-grp','<label>\u0423\u0432\u0435\u0434\u043e\u043c\u043b\u0435\u043d\u0438\u044f</label>');
      function pmsg(){ var perm=''; try{ perm=(window.Notification&&Notification.permission)||''; }catch(e){} return perm==='granted'?'Push-\u0443\u0432\u0435\u0434\u043e\u043c\u043b\u0435\u043d\u0438\u044f \u0432\u043a\u043b\u044e\u0447\u0435\u043d\u044b.':(perm==='denied'?'\u0423\u0432\u0435\u0434\u043e\u043c\u043b\u0435\u043d\u0438\u044f \u0437\u0430\u0431\u043b\u043e\u043a\u0438\u0440\u043e\u0432\u0430\u043d\u044b \u0432 \u0431\u0440\u0430\u0443\u0437\u0435\u0440\u0435.':'\u0412\u043a\u043b\u044e\u0447\u0438\u0442\u0435, \u0447\u0442\u043e\u0431\u044b \u043d\u0435 \u043f\u0440\u043e\u043f\u0443\u0441\u043a\u0430\u0442\u044c \u0441\u043e\u043e\u0431\u0449\u0435\u043d\u0438\u044f.'); }
      var info=el('div'); info.style.cssText='font-size:13px;color:var(--text-muted);margin-bottom:8px;'; info.textContent=pmsg();
      ng.appendChild(info);
      var nb=el('button','small-btn','\uD83D\uDD14 \u0412\u043a\u043b\u044e\u0447\u0438\u0442\u044c \u0443\u0432\u0435\u0434\u043e\u043c\u043b\u0435\u043d\u0438\u044f'); nb.onclick=function(){ try{ if(window.requestNotificationPermission) window.requestNotificationPermission(); else { var x=$('notifBtn'); if(x) x.click(); } }catch(e){} setTimeout(function(){ info.textContent=pmsg(); },800); };
      ng.appendChild(nb); nt.appendChild(ng);
    }
    var pp=panelFor('profile');
    if(!pp.querySelector('.osx-prof-grp')){ var pg=el('div','form-group osx-prof-grp','<label>\u041f\u0440\u043e\u0444\u0438\u043b\u044c</label><div style="font-size:13px;color:var(--text-muted);margin-bottom:8px;">\u0418\u043c\u044f, @username, \u0430\u0432\u0430\u0442\u0430\u0440, \u0431\u0430\u043d\u043d\u0435\u0440 \u0438 \u043e\u043f\u0438\u0441\u0430\u043d\u0438\u0435.</div>'); var pb=el('button','small-btn','\u270F\uFE0F \u0420\u0435\u0434\u0430\u043a\u0442\u0438\u0440\u043e\u0432\u0430\u0442\u044c \u043f\u0440\u043e\u0444\u0438\u043b\u044c'); pb.onclick=function(){ closeSet(); var e=$('editProfileBtn'); if(e) e.click(); }; pg.appendChild(pb); pp.appendChild(pg); }
    var ac=panelFor('account');
    if(!ac.querySelector('.osx-acc-grp')){ var em=''; try{ em=(firebase.auth().currentUser||{}).email||''; }catch(e){} var ag=el('div','form-group osx-acc-grp','<label>\u0410\u043a\u043a\u0430\u0443\u043d\u0442</label>'+(em?'<div style="font-size:13px;color:var(--text-muted);margin-bottom:8px;">'+em+'</div>':'')); var lb=el('button','small-btn','\uD83D\uDEaA \u0412\u044b\u0439\u0442\u0438 \u0438\u0437 \u0430\u043a\u043a\u0430\u0443\u043d\u0442\u0430'); lb.style.background='#d83c3e'; lb.style.color='#fff'; lb.onclick=function(){ var e=$('logoutBtn'); if(e) e.click(); }; ag.appendChild(lb); ac.appendChild(ag); }
    var sp=panelFor('sessions');
    if(sp && !sp.querySelector('#osxSessionsBlock')){
      sp.innerHTML='<div class="form-group osx-devices-card" id="osxSessionsBlock"><label>💻 Устройства и сессии</label><div class="osx-devices-sub">Активные входы в аккаунт. IP и город требуют серверной части, пока отображаются данные браузера.</div><button class="small-btn osx-devices-refresh" id="osxRefreshSessions">🔄 Обновить список</button><div id="osxSessionsList" class="osx-sessions-list">Загрузка…</div></div>';
      setTimeout(function(){ try{ if(window.osxLoadSessions) window.osxLoadSessions(); }catch(e){} }, 60);
    }
    if(ac && !ac.querySelector('.osx-pwd-grp')){
      var pwg=el('div','form-group osx-pwd-grp','<label>Смена пароля</label><div style="font-size:13px;color:var(--text-muted);margin-bottom:8px;">Сначала введите текущий пароль, затем новый.</div>');
      var cur=el('input'); cur.type='password'; cur.placeholder='Текущий пароль'; cur.autocomplete='current-password'; cur.style.cssText='width:100%;margin-bottom:8px;';
      var nw=el('input'); nw.type='password'; nw.placeholder='Новый пароль (мин. 6)'; nw.autocomplete='new-password'; nw.style.cssText='width:100%;margin-bottom:8px;';
      var nw2=el('input'); nw2.type='password'; nw2.placeholder='Повторите новый пароль'; nw2.autocomplete='new-password'; nw2.style.cssText='width:100%;margin-bottom:8px;';
      var pmsg=el('div'); pmsg.style.cssText='font-size:12.5px;margin:2px 0 8px;min-height:16px;';
      var pbtn=el('button','small-btn','🔑 Сменить пароль'); pbtn.style.background='var(--accent,#5865f2)'; pbtn.style.color='#fff'; pbtn.style.justifyContent='center';
      pbtn.onclick=async function(){
        var setM=function(t,ok){ pmsg.textContent=t; pmsg.style.color=ok?'var(--green,#23a55a)':'var(--red,#ed4245)'; };
        var a; try{ a=firebase.auth(); }catch(e){}
        var u=a&&a.currentUser;
        if(!u||!u.email){ setM('❌ Нет активной сессии.',false); return; }
        var cp=cur.value||'', np=nw.value||'', np2=nw2.value||'';
        if(!cp||!np){ setM('Заполните все поля.',false); return; }
        if(np.length<6){ setM('❌ Новый пароль слишком короткий (мин. 6).',false); return; }
        if(np!==np2){ setM('❌ Пароли не совпадают.',false); return; }
        if(np===cp){ setM('❌ Новый пароль совпадает с текущим.',false); return; }
        pbtn.disabled=true; setM('Меняем пароль…',true);
        try{
          var cred=firebase.auth.EmailAuthProvider.credential(u.email, cp);
          await u.reauthenticateWithCredential(cred);
          await u.updatePassword(np);
          try{ if(window.db && window.currentUser) await db.collection('users').doc(currentUser.uid).update({ passwordChangedAt: Date.now() }); }catch(e){}
          cur.value=nw.value=nw2.value='';
          setM('✅ Пароль изменён.',true);
          if(window.showToast) showToast('✅ Пароль изменён', true);
        }catch(e){ setM((window.osxAuthErr?osxAuthErr(e):((e&&e.message)||'Ошибка.')),false); }
        finally{ pbtn.disabled=false; }
      };
      pwg.appendChild(cur); pwg.appendChild(nw); pwg.appendChild(nw2); pwg.appendChild(pmsg); pwg.appendChild(pbtn); ac.appendChild(pwg);
    }
    CATS.forEach(function(c){ if(panels[c.id]){ bd.appendChild(panels[c.id]); var nb2=nav.querySelector('button[data-cat="'+c.id+'"]'); if(nb2) nav.appendChild(nb2); } });
    CATS.forEach(function(c){ var p=panels[c.id]; if(!p) return; var nb3=nav.querySelector('button[data-cat="'+c.id+'"]'); if(nb3) nb3.style.display=(p.children.length===0)?'none':''; });
    var anyActive=Object.keys(panels).some(function(k){ return panels[k].classList.contains('active'); });
    if(!anyActive) select('appearance');
    } finally { tabify._busy=false; }
  }
  function openSet(){ var b=$('settingsBtn'); if(b) b.click(); }
  function addGear(){ if($('osxGearBtn')) return; if(!$('sidebar')) return; var g=el('button','','<i class="fas fa-gear"></i>'); g.id='osxGearBtn'; g.title='\u041d\u0430\u0441\u0442\u0440\u043e\u0439\u043a\u0438'; g.onclick=function(e){ e.preventDefault(); e.stopPropagation(); openSet(); }; document.body.appendChild(g); }
  function bindAvatarEdit(){ var ed=document.querySelector('.avatar-wrapper .edit-icon'); if(ed && !ed._osxb){ ed._osxb=true; ed.addEventListener('click', function(e){ e.stopPropagation(); e.preventDefault(); var b=$('editProfileBtn'); if(b) b.click(); }, true); } }
  (function(){
    // v0.2.12: settings build ONCE on first open. No childList observer => no infinite reflow/flicker loop.
    var sm=$('settingsModal'); if(!sm){ return; }
    var built=false;
    function build(){ if(built) return; built=true; try{ tabify(); }catch(e){} sm.classList.add('osx-built'); setTimeout(function(){ try{ tabify(); }catch(e){} }, 120); setTimeout(function(){ try{ tabify(); }catch(e){} }, 450); }
    function onOpen(){ if(!sm.classList.contains('active')) return; build(); var box=$('osxStatsBox'); if(box && typeof statsHtml==='function'){ try{ box.innerHTML=statsHtml(); }catch(e){} } }
    if(window.MutationObserver){ var mo=new MutationObserver(onOpen); mo.observe(sm, { attributes:true, attributeFilter:['class'] }); }
    var sb=$('settingsBtn'); if(sb) sb.addEventListener('click', function(){ setTimeout(onOpen, 0); });
  })();
  setInterval(function(){ addGear(); bindAvatarEdit(); }, 600);
  document.addEventListener('DOMContentLoaded', function(){ addGear(); bindAvatarEdit(); });
  console.log('[OSANTIX] settings v2 loaded');
})();
