/* OSANTIX · Telegram-шторка профиля и верхняя панель поиска
   Фича-модуль (блок патча). */
(function(){
  function $(id){ return document.getElementById(id); }
  function ce(tag, cls, html){ var e=document.createElement(tag); if(cls) e.className=cls; if(html!=null) e.innerHTML=html; return e; }
  var built=false;

  function openDrawer(){ syncHead(); $('tgDrawer').classList.add('open'); $('tgDrawerBackdrop').classList.add('open'); }
  function closeDrawer(){ $('tgDrawer').classList.remove('open'); $('tgDrawerBackdrop').classList.remove('open'); }

  function clickHidden(id){ var b=$(id); if(b){ b.click(); return true; } return false; }

  function isDark(){ var t=document.documentElement.getAttribute('data-theme'); return t!=='light'; }
  function setDark(on){ var t=on?'dark':'light'; try{ if(typeof window.setTheme==='function'){ window.setTheme(t); } else { document.documentElement.setAttribute('data-theme',t); try{ localStorage.setItem('osantix-theme',t);}catch(e){} } }catch(e){ document.documentElement.setAttribute('data-theme',t); } }

  function syncHead(){
    var img=$('avatarImg'); var da=$('tgDAvatar'); var fb=$('tgDAvatarFb');
    var src = img && img.getAttribute('src');
    if(src){ da.src=src; da.style.display='block'; if(fb) fb.style.display='none'; }
    else if(fb){ fb.style.display='flex'; da.style.display='none'; }
    var nm=$('displayNameText');
    var nmEl=$('tgDName');
    if (nmEl) {
        // Меняем только текст ника: textContent= стёр бы вложенный префикс-бейдж.
        var nameText = (nm&&nm.textContent&&nm.textContent!=='\u0417\u0430\u0433\u0440\u0443\u0437\u043a\u0430...')? nm.textContent : 'OSANTIX';
        var tn=null; for(var ni=0;ni<nmEl.childNodes.length;ni++){ if(nmEl.childNodes[ni].nodeType===3 && nmEl.childNodes[ni].nodeValue.trim()){ tn=nmEl.childNodes[ni]; break; } }
        if (tn) tn.nodeValue = nameText; else nmEl.insertBefore(document.createTextNode(nameText), nmEl.firstChild);
    }
    try{
      var __dh=da.parentNode; var __db=$('tgDrawerDevBadge');
      if(!__db && __dh){ __db=document.createElement('span'); __db.id='tgDrawerDevBadge'; __dh.appendChild(__db); }
      if(__db){ var __self={online:true, device:osxDetectDevice(), showDevice:osxShowDevice()}; __db.innerHTML=osxDevBadge(__self); }
    }catch(e){}
    var un=$('usernameText'); $('tgDUser').textContent = un? (un.textContent||'') : '';
    try{
      var d=(typeof currentUserData!=='undefined'&&currentUserData)||window.currentUserData||{};
      var pf=d.prefix||null, ptxt=d.prefixText||d.customPrefix||'';
      var ic=$('tgDPrefixIcon'), tt=$('tgDPrefixText');
      var img='', txt='';
      if(pf){ if(typeof pf==='string'){ if(/^https?:\/\//i.test(pf)) img=pf; else txt=pf; } else if(typeof pf==='object'){ img=pf.img||pf.image||pf.url||pf.icon||pf.src||''; txt=pf.text||pf.label||pf.caption||pf.name||pf.title||''; } }
      if(!ptxt) ptxt=txt || '';
      if(ic){ ic.innerHTML=img?('<img src="'+String(img).replace(/"/g,'&quot;')+'" alt="">'):(txt?'<span class="osx-prefix-t">'+txt+'</span>':''); ic.className='osx-prefix tg-dprefix'; ic.style.display=(img||txt)?'inline-flex':'none'; }
      if(tt){ tt.textContent=ptxt; tt.style.display=ptxt?'inline':'none'; }
    }catch(e){}
    if(fb){ var t=$('tgDName').textContent.trim(); fb.textContent = t? t.charAt(0).toUpperCase() : 'O'; }
    var sw=$('tgSwNight'); if(sw){ sw.classList.toggle('on', isDark()); }
    var g=$('tgSwGhost'); if(g){ g.classList.toggle('on', document.body.classList.contains('tg-ghost')); }
  }

  function buildDrawer(){
    var bd=ce('div'); bd.id='tgDrawerBackdrop'; bd.addEventListener('click', closeDrawer);
    var dr=ce('div'); dr.id='tgDrawer';
    // header
    var head=ce('div','tg-dhead');
    var av=document.createElement('img'); av.id='tgDAvatar'; av.className='tg-davatar'; av.alt='';
    var fb=ce('div','tg-davatar-fallback'); fb.id='tgDAvatarFb'; fb.textContent='O'; fb.style.display='none';
    head.appendChild(av); head.appendChild(fb);
    var nm=ce('div','tg-dname'); nm.id='tgDName'; nm.textContent='OSANTIX';
    var un=ce('div','tg-duser'); un.id='tgDUser'; un.textContent='';
    // Префикс-галочка сразу после ника, до @username
    var ttl=ce('div','tg-dtitle','<span id="tgDPrefixIcon"></span><span id="tgDPrefixText"></span>');
    nm.appendChild(ttl);
    head.appendChild(nm); head.appendChild(un);
    dr.appendChild(head);
    // list
    var list=ce('div','tg-dlist');
    function item(icon,label,onclick,opts){ opts=opts||{}; var b=ce('button','tg-di','<i class="fas '+icon+'"></i><span>'+label+'</span>'); if(opts.sw){ var s=ce('div','tg-switch'+(opts.on?' on':'')); s.id=opts.swId; b.appendChild(s); } b.addEventListener('click', function(e){ e.preventDefault(); onclick(e); }); list.appendChild(b); return b; }
    function sep(){ list.appendChild(ce('div','tg-sep')); }

    item('fa-user','\u041c\u043e\u0439 \u043f\u0440\u043e\u0444\u0438\u043b\u044c', function(){ closeDrawer(); clickHidden('editProfileBtn'); });
    sep();
    item('fa-users','\u0421\u043e\u0437\u0434\u0430\u0442\u044c \u0433\u0440\u0443\u043f\u043f\u0443', function(){ closeDrawer(); if(!clickHidden('newGroupBtn')){ var m=$('createGroupModal'); if(m) m.classList.add('active'); } });
    item('fa-bullhorn','\u0421\u043e\u0437\u0434\u0430\u0442\u044c \u043a\u0430\u043d\u0430\u043b', function(){ closeDrawer(); showToast('\u041a\u0430\u043d\u0430\u043b\u044b \u0431\u0443\u0434\u0443\u0442 \u0434\u043e\u0441\u0442\u0443\u043f\u043d\u044b \u043f\u043e\u0437\u0436\u0435'); });
    item('fa-address-book','\u041a\u043e\u043d\u0442\u0430\u043a\u0442\u044b', function(){ closeDrawer(); if(window.openFriendsPanel) window.openFriendsPanel(); });
    item('fa-bookmark','\u0418\u0437\u0431\u0440\u0430\u043d\u043d\u043e\u0435', function(){ closeDrawer(); if(window.openSavedChat) window.openSavedChat(); });
    item('fa-gear','\u041d\u0430\u0441\u0442\u0440\u043e\u0439\u043a\u0438', function(){ closeDrawer(); if(!clickHidden('settingsBtn')){ var __sm=document.getElementById('settingsModal'); if(__sm) __sm.classList.add('active'); } });
    sep();
    item('fa-moon','\u041d\u043e\u0447\u043d\u043e\u0439 \u0440\u0435\u0436\u0438\u043c', function(){ var on=!isDark(); setDark(on); var s=$('tgSwNight'); if(s) s.classList.toggle('on', on); }, {sw:true, swId:'tgSwNight', on:isDark()});
    item('fa-ghost','\u0420\u0435\u0436\u0438\u043c \u043f\u0440\u0438\u0437\u0440\u0430\u043a\u0430', function(){ var on=!document.body.classList.contains('tg-ghost'); document.body.classList.toggle('tg-ghost', on); try{ localStorage.setItem('osantix-ghost', on?'1':'0'); }catch(e){} var s=$('tgSwGhost'); if(s) s.classList.toggle('on', on); if(window.osxGhost) window.osxGhost(on); }, {sw:true, swId:'tgSwGhost', on:document.body.classList.contains('tg-ghost')});
    dr.appendChild(list);
    // footer
    var foot=ce('div','tg-dfoot');
    
    foot.innerHTML='<b>OSANTIX Desktop</b> · build 4<br><span class="tg-dlink" id="tgAbout">\u041e \u043f\u0440\u043e\u0433\u0440\u0430\u043c\u043c\u0435</span> \u00b7 <span class="tg-dlink" id="tgLogout">\u0412\u044b\u0439\u0442\u0438</span>';
    dr.appendChild(foot);
    document.body.appendChild(bd);
    document.body.appendChild(dr);
    foot.querySelector('#tgAbout').addEventListener('click', function(){ closeDrawer(); clickHidden('aboutBtn'); });
    foot.querySelector('#tgLogout').addEventListener('click', function(){ closeDrawer(); clickHidden('logoutBtn'); });
    // restore ghost pref
    try{ if(localStorage.getItem('osantix-ghost')==='1') document.body.classList.add('tg-ghost'); }catch(e){}
  }

  function injectTopBar(sb){
    if($('tgTopBar')) return;
    var bar=ce('div'); bar.id='tgTopBar';
    var burger=ce('button', null, '<i class="fas fa-bars"></i>'); burger.id='tgBurger'; burger.title='\u041c\u0435\u043d\u044e';
    burger.addEventListener('click', function(e){ e.preventDefault(); e.stopPropagation(); openDrawer(); });
    var wrap=ce('div'); wrap.id='tgSearchWrap'; wrap.innerHTML='<i class="fas fa-search"></i>';
    var inp=document.createElement('input'); inp.id='tgSearch'; inp.type='text'; inp.placeholder='\u041f\u043e\u0438\u0441\u043a';
    inp.addEventListener('input', function(){ window.__chatFilter=this.value; try{ if(typeof window.renderChatList==='function') window.renderChatList(); }catch(e){} var old=$('chatFilterInput'); if(old){ old.value=this.value; } });
    wrap.appendChild(inp);
    bar.appendChild(burger); bar.appendChild(wrap);
    sb.insertBefore(bar, sb.firstChild);
    // hide old duplicate search row
    var old=$('chatFilterInput'); if(old){ var row=old.parentElement; if(row) row.classList.add('osx-tg-hide'); }
  }

  function tick(){
    if(!built){ buildDrawer(); built=true; }
    var sb=$('sidebar'); if(sb){ injectTopBar(sb); }
  }
  document.addEventListener('keydown', function(e){ if(e.key==='Escape'){ closeDrawer(); } });
  setInterval(tick, 500);
  document.addEventListener('DOMContentLoaded', tick);
  tick();
})();
