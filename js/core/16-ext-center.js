/* OSANTIX · Расширения 3: XP/монеты, Центр, казино, магазин, каналы, /stata
   Модуль выделен из основного скрипта без изменения логики. */
(function(){
  if (window.__osxExt3Loaded) return;
  window.__osxExt3Loaded = true;

  function DB(){ try { return db; } catch(e){ return window.db; } }
  function AUTH(){ try { return auth; } catch(e){ return window.auth; } }
  function FB(){ try { return firebase; } catch(e){ return window.firebase; } }
  function ME(){ try { return currentUser; } catch(e){ return window.currentUser; } }
  function MEDATA(){ try { return currentUserData; } catch(e){ return window.currentUserData || {}; } }
  function CHATWITH(){ try { return currentChatWith; } catch(e){ return window.currentChatWith; } }
  function toast(m, ok){ try { showToast(m, ok); } catch(e){ try{ window.showToast(m,ok);}catch(_){ console.log(m);} } }
  function esc(s){ try { return escapeHtml(s); } catch(e){ return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); } }
  function inc(n){ try { return FB().firestore.FieldValue.increment(n); } catch(e){ return n; } }
  function svt(){ try { return FB().firestore.FieldValue.serverTimestamp(); } catch(e){ return new Date(); } }
  function arrU(v){ try { return FB().firestore.FieldValue.arrayUnion(v); } catch(e){ return [v]; } }

  var ADMIN_EMAILS = ['byeqweriq@gmail.com','mrosantium@gmail.com','playnik048@gmail.com'];
  function isAdmin(){ try { var u=AUTH().currentUser; return !!(u && ADMIN_EMAILS.indexOf((u.email||'').toLowerCase())>=0); } catch(e){ return false; } }
  var CUR = { name:'Pro100 Coin', icon:'\uD83E\uDE99' }; 
  function coinFmt(n){ return CUR.icon + ' ' + (n==null?0:n); }

  var XP_PER_MSG = 4, COIN_PER_MSG = 0;
  var SPIN_COST = 8;
  var DAILY_XP = 40, DAILY_COIN = 1;
  function levelFromXp(xp){ return Math.floor((xp||0)/100); }
  function xpForNext(level){ return (level+1)*100; }
  function maxExtraUsernames(level){ return level>=10 ? 2 : 0; }
  function canRoulette(level){ return level>=1; }

  var PRIZES = [
    { e:'\uD83C\uDF1F', base:5,  w:26 },
    { e:'\uD83C\uDF40', base:6,  w:22 },
    { e:'\uD83C\uDF88', base:4,  w:22 },
    { e:'\uD83D\uDD25', base:14, w:12 },
    { e:'\uD83D\uDC8E', base:18, w:8 },
    { e:'\uD83D\uDC51', base:28, w:5 },
    { e:'\uD83E\uDD84', base:45, w:3 },
    { e:'\uD83D\uDC09', base:65, w:1.6 },
    { e:'\uD83D\uDEF8', base:140,w:0.4 }
  ];
  function prizeBase(e){ for(var i=0;i<PRIZES.length;i++) if(PRIZES[i].e===e) return PRIZES[i].base; return 50; }
  function rollPrize(){ var tot=0,i; for(i=0;i<PRIZES.length;i++) tot+=PRIZES[i].w; var r=Math.random()*tot; for(i=0;i<PRIZES.length;i++){ r-=PRIZES[i].w; if(r<=0) return PRIZES[i]; } return PRIZES[0]; }

  (function(){
    var st=document.createElement('style');
    st.textContent = ''+
    '.osx-badges{display:inline-flex;gap:3px;align-items:center;vertical-align:middle;margin-left:4px;}'+
    '.osx-vbadge{color:#fff;background:#3ba55d;border-radius:50%;font-size:9px;width:14px;height:14px;display:inline-flex;align-items:center;justify-content:center;font-weight:900;}'+
    '.osx-scam{color:#fff;background:#ed4245;border-radius:6px;font-size:9px;font-weight:900;padding:1px 5px;letter-spacing:.5px;}'+
    '.osx-eq{font-size:13px;}'+
    '.osx-lvl{color:var(--text-muted);background:var(--bg-tertiary);border:1px solid var(--border-color);border-radius:8px;font-size:9px;font-weight:700;padding:1px 6px;}'+
    '.osx-ghost{opacity:.7;font-style:italic;}'+
    '.osx-chv{color:#3ba55d;font-weight:900;margin-right:3px;}'+
    '.osx-modal{position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:9999;display:none;align-items:center;justify-content:center;padding:16px;}'+
    '.osx-modal.active{display:flex;}'+
    '.osx-card{background:var(--bg-secondary,#2b2d31);border:1px solid var(--border,#1f2023);border-radius:14px;max-width:560px;width:100%;max-height:88vh;overflow:auto;padding:18px;color:var(--text-primary,#fff);}'+
    '.osx-tabbtn{background:none;border:none;color:var(--text-secondary,#b5bac1);cursor:pointer;padding:7px 12px;font-weight:700;border-radius:8px;}'+
    '.osx-tabbtn.active{background:var(--accent,#5865f2);color:#fff;}'+
    '.osx-btn{background:var(--accent,#5865f2);color:#fff;border:none;border-radius:8px;padding:8px 14px;cursor:pointer;font-weight:700;}'+
    '.osx-btn.sec{background:var(--bg-tertiary,#1e1f22);color:var(--text-primary,#fff);}'+
    '.osx-btn:disabled{opacity:.5;cursor:not-allowed;}'+
    '.osx-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;}'+
    '.osx-input{background:var(--bg-tertiary,#1e1f22);border:1px solid var(--border,#1f2023);color:var(--text-primary,#fff);border-radius:8px;padding:8px;width:100%;}'+
    '.osx-wheel{font-size:64px;text-align:center;padding:14px;min-height:80px;}'+
    '.osx-chip{display:inline-flex;align-items:center;gap:4px;background:var(--bg-tertiary,#1e1f22);border-radius:10px;padding:5px 9px;margin:3px;font-size:18px;}'+
    '.osx-list-item{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px;border-bottom:1px solid var(--border,#1f2023);}'+
    '.osx-tabrow-btn{}';
    document.head.appendChild(st);
  })();

  function myRef(){ var u=ME(); return u ? DB().collection('users').doc(u.uid) : null; }
  function getMy(){ var r=myRef(); return r ? r.get().then(function(d){ return d.data()||{}; }) : Promise.resolve({}); }
  function ensureMyDefaults(){
    var r=myRef(); if(!r) return;
    r.get().then(function(d){
      var x=d.data()||{}, patch={};
      if(typeof x.xp!=='number') patch.xp=0;
      if(typeof x.level!=='number') patch.level=0;
      if(typeof x.coins!=='number') patch.coins=10;
      if(!Array.isArray(x.usernames)) patch.usernames=[];
      if(!Array.isArray(x.badges)) patch.badges=[];
      if(Object.keys(patch).length) r.set(patch,{merge:true}).catch(function(){});
    }).catch(function(){});
  }

  var __lastAward=0;
  function grantActivity(){
    var now=Date.now(); if(now-__lastAward<2500) return; __lastAward=now;
    var r=myRef(); if(!r) return;
    r.get().then(function(d){
      var x=d.data()||{}; var xp=(x.xp||0)+XP_PER_MSG; var oldL=levelFromXp(x.xp||0), newL=levelFromXp(xp);
      r.set({ xp:xp, level:newL, coins:(x.coins||0)+COIN_PER_MSG },{merge:true}).catch(function(){});
      if(newL>oldL){ toast('\u2B50 \u041D\u043E\u0432\u044B\u0439 \u0443\u0440\u043E\u0432\u0435\u043D\u044C: '+newL+(newL===10?' \u2014 \u0434\u043E\u0441\u0442\u0443\u043F\u043D\u044B \u0434\u043E\u043F. @username!':'')+(newL===15?' \u2014 \u043E\u0442\u043A\u0440\u044B\u0442\u0430 \u0440\u0443\u043B\u0435\u0442\u043A\u0430!':''), true); }
    }).catch(function(){});
  }

  function normUser(s){ return (s||'').toLowerCase().replace(/[^a-z0-9_]/g,''); }
  function usernameTaken(name, myUid){
    name=normUser(name);
    return DB().collection('users').where('username','==',name).limit(2).get().then(function(q){
      var taken=false; q.forEach(function(d){ if(d.id!==myUid) taken=true; });
      if(taken) return true;
      return DB().collection('users').where('usernames','array-contains',name).limit(3).get().then(function(q2){
        q2.forEach(function(d){ if(d.id!==myUid) taken=true; }); return taken;
      });
    });
  }
  
  function changePrimary(name){
    var u=ME(); if(!u) return;
    name=normUser(name);
    if(name.length<2){ toast('\u041C\u0438\u043D\u0438\u043C\u0443\u043C 2 \u0441\u0438\u043C\u0432\u043E\u043B\u0430'); return; }
    usernameTaken(name, u.uid).then(function(t){
      if(t){ toast('\u26D4 @'+name+' \u0443\u0436\u0435 \u0437\u0430\u043D\u044F\u0442'); return; }
      DB().collection('users').doc(u.uid).set({ username:name },{merge:true}).then(function(){
        toast('\u2705 @username \u043E\u0431\u043D\u043E\u0432\u043B\u0451\u043D: @'+name, true);
        try { var el=document.getElementById('usernameText'); if(el) el.innerText='@'+name; } catch(e){}
        renderAccountTab();
      }).catch(function(e){ toast('\u041E\u0448\u0438\u0431\u043A\u0430: '+e.message); });
    });
  }
  function addExtraUsername(name){
    var u=ME(); if(!u) return; name=normUser(name);
    if(name.length<2){ toast('\u041C\u0438\u043D\u0438\u043C\u0443\u043C 2 \u0441\u0438\u043C\u0432\u043E\u043B\u0430'); return; }
    getMy().then(function(x){
      var lvl=levelFromXp(x.xp||0); var extras=Array.isArray(x.usernames)?x.usernames:[];
      if(extras.length>=maxExtraUsernames(lvl)){ toast('\u26D4 \u041B\u0438\u043C\u0438\u0442 \u0434\u043E\u043F. \u044E\u0437\u0435\u0440\u043D\u0435\u0439\u043C\u043E\u0432 (\u0443\u0440\u043E\u0432\u0435\u043D\u044C 10+ \u0434\u0430\u0451\u0442 2)'); return; }
      usernameTaken(name,u.uid).then(function(t){
        if(t){ toast('\u26D4 @'+name+' \u0437\u0430\u043D\u044F\u0442'); return; }
        DB().collection('users').doc(u.uid).set({ usernames: arrU(name) },{merge:true}).then(function(){ toast('\u2705 \u0414\u043E\u0431\u0430\u0432\u043B\u0435\u043D @'+name, true); renderAccountTab(); }).catch(function(e){ toast(e.message); });
      });
    });
  }

  var flagCache={}, flagPending={};
  function ensureFlags(uid){
    if(!uid || flagPending[uid] || flagCache[uid]!==undefined) return;
    flagPending[uid]=1;
    DB().collection('users').doc(uid).get().then(function(d){
      if(!d.exists){ flagCache[uid]={disabled:true}; }
      else { var x=d.data(); flagCache[uid]={ verified:!!x.verified, scam:!!x.scam, disabled:!!(x.disabled||x.deleted), equipped:x.equipped||'', level:(x.level||levelFromXp(x.xp||0)||0), prefix:osxParsePrefixV2(x.prefix) }; }
      flagPending[uid]=0;
    }).catch(function(){ flagPending[uid]=0; });
  }
  function osxParsePrefixV2(p){ if(!p) return null; var img='',txt=''; if(typeof p==='string'){ var s=p.trim(); if(!s) return null; if(/^https?:\/\//i.test(s)&&/\.(png|jpe?g|gif|webp|svg)(\?|$)/i.test(s)) img=s; else txt=s; } else if(typeof p==='object'){ img=p.img||p.image||p.url||p.icon||p.src||''; txt=p.text||p.label||p.caption||p.name||p.title||''; } if(!img&&!txt) return null; return { img:String(img), text:String(txt) }; }
  function osxPrefixV2Html(pf){ if(!pf) return ''; var q=function(s){ return (''+s).replace(/"/g,'&quot;'); }; var h='<span class="osx-prefix" title="'+q(pf.text||'')+'">'; if(pf.img) h+='<img src="'+q(pf.img)+'" alt="">'; if(pf.text) h+='<span class="osx-prefix-t">'+esc(pf.text)+'</span>'; h+='</span>'; return h; }
  function badgeHtml(f){
    if(!f) return '';
    var h=osxPrefixV2Html(f.prefix);
    if(f.verified) h+='<span class="osx-vbadge" title="\u0412\u0435\u0440\u0438\u0444\u0438\u0446\u0438\u0440\u043E\u0432\u0430\u043D">\u2713</span>';
    if(f.scam) h+='<span class="osx-scam" title="\u041C\u043E\u0448\u0435\u043D\u043D\u0438\u043A">\u0421\u041A\u0410\u041C</span>';
    if(f.equipped) h+='<span class="osx-eq">'+f.equipped+'</span>';
    if(f.level>0) h+='<span class="osx-lvl" title="\u0423\u0440\u043E\u0432\u0435\u043D\u044C">'+f.level+'</span>';
    return h;
  }
  function decorate(nameEl, uid, beforeEl){
    if(!nameEl || !uid) return;
    if(flagCache[uid]===undefined){ ensureFlags(uid); }
    var f=flagCache[uid];
    var ver = f ? [f.verified,f.scam,f.disabled,f.equipped,f.level,(f.prefix?f.prefix.img+'~'+f.prefix.text:'')].join('|') : 'pending';
    if(nameEl.getAttribute('data-osx-v')===ver) return;
    nameEl.setAttribute('data-osx-v',ver);
    var old=nameEl.querySelector('.osx-badges'); if(old) old.remove();
    if(!f) return;
    if(f.disabled){
      
      var tn=null; for(var i=0;i<nameEl.childNodes.length;i++){ if(nameEl.childNodes[i].nodeType===3 && nameEl.childNodes[i].nodeValue.trim()){ tn=nameEl.childNodes[i]; break; } }
      if(tn){ tn.nodeValue='\uD83D\uDC7B \u0423\u0434\u0430\u043B\u0451\u043D\u043D\u044B\u0439 \u0430\u043A\u043A\u0430\u0443\u043D\u0442 '; }
      nameEl.classList.add('osx-ghost');
      return;
    }
    var span=document.createElement('span'); span.className='osx-badges'; span.innerHTML=badgeHtml(f);
    if(span.innerHTML){
      // Бейджи и префикс идут СРАЗУ после ника, до статус-кружка.
      var statusEl=nameEl.querySelector('#profileStatusCircle');
      var cp=nameEl.querySelector('#profileCustomPrefix');
      var before=cp || statusEl || beforeEl;
      if(before && before.parentNode===nameEl) nameEl.insertBefore(span, before); else nameEl.appendChild(span);
    }
  }
  function scanAll(){
    try {
      var items=document.querySelectorAll('#chatsList .chat-item');
      items.forEach(function(it){ var uid=it.getAttribute('data-chat-id'); var n=it.querySelector('.chat-name'); decorate(n, uid, n?n.querySelector('.chat-time'):null); });
    } catch(e){}
    try {
      var us=document.querySelectorAll('#searchResults .user-item');
      us.forEach(function(it){ var uid=it.getAttribute('data-id'); var n=it.querySelector('.user-info strong'); decorate(n, uid); });
    } catch(e){}
    try {
      var mode; try{ mode=window.currentMode; }catch(_){ }
      if(mode!=='group' && CHATWITH()){ var hn=document.getElementById('chatHeaderName'); if(hn && hn.parentNode) decorate(hn.parentNode, CHATWITH(), document.getElementById('encBadge')); }
    } catch(e){}
  }
  setInterval(scanAll, 900);
  setInterval(function(){ flagCache={}; }, 30000); 
  try { var mo=new MutationObserver(function(){ scanAll(); }); var cl=document.getElementById('chatsList'); if(cl) mo.observe(cl,{childList:true,subtree:true}); var sr=document.getElementById('searchResults'); if(sr) mo.observe(sr,{childList:true,subtree:true}); } catch(e){}

  if (typeof window.showUserProfile === 'function' && !window.__osxProfWrapped){
    window.__osxProfWrapped=true;
    var _show=window.showUserProfile;
    window.showUserProfile=function(uid){ var r=_show.apply(this, arguments); setTimeout(function(){ injectProfileExtras(uid); }, 80); return r; };
  }
  function injectProfileExtras(uid){
    var box=document.getElementById('viewProfileContent'); if(!box) return;
    if(box.querySelector('#osxProfExtra')) box.querySelector('#osxProfExtra').remove();
    DB().collection('users').doc(uid).get().then(function(d){
      var x=d.exists?d.data():{}; var me=ME(); var mine=me&&me.uid===uid;
      var lvl=(x.level||levelFromXp(x.xp||0)||0);
      var wrap=document.createElement('div'); wrap.id='osxProfExtra'; wrap.style.cssText='margin-top:10px;text-align:left;border-top:1px solid var(--border,#1f2023);padding-top:10px;';
      var html='<div class="osx-row" style="justify-content:center;margin-bottom:8px;">'+
        '<span class="osx-lvl" style="font-size:11px;">\u0423\u0440\u043E\u0432\u0435\u043D\u044C '+lvl+'</span>'+
        (x.verified?'<span class="osx-vbadge" style="width:18px;height:18px;">\u2713</span>':'')+
        (x.scam?'<span class="osx-scam">\u0421\u041A\u0410\u041C</span>':'')+
        (x.disabled?'<span class="osx-scam" style="background:#555;">\uD83D\uDC7B \u0423\u0434\u0430\u043B\u0451\u043D</span>':'')+
        '</div>';
      var badges=Array.isArray(x.badges)?x.badges:[];
      if(badges.length && !x.hideRewards){ html+='<div style="font-size:11px;color:var(--text-secondary,#b5bac1);margin-bottom:3px;">\u0417\u043D\u0430\u0447\u043A\u0438:</div><div class="osx-badge-grid">'+badges.map(function(b){ return '<span class="osx-chip sm">'+b+'</span>'; }).join('')+'</div>'; }
      if(x.equipped){ html+='<div style="margin-top:4px;font-size:12px;">\u041D\u0430\u0434\u0435\u0442: <span style="font-size:20px;">'+x.equipped+'</span></div>'; }
      wrap.innerHTML=html;
      
      if(isAdmin() && !mine){
        var ab=document.createElement('div'); ab.className='osx-row'; ab.style.marginTop='10px';
        function mk(label,fn){ var b=document.createElement('button'); b.className='osx-btn sec'; b.style.fontSize='12px'; b.textContent=label; b.onclick=fn; return b; }
        ab.appendChild(mk((x.verified?'\u2796 \u0421\u043D\u044F\u0442\u044C \u0433\u0430\u043B\u043E\u0447\u043A\u0443':'\u2713 \u0412\u044B\u0434\u0430\u0442\u044C \u0433\u0430\u043B\u043E\u0447\u043A\u0443'), function(){ DB().collection('users').doc(uid).set({verified:!x.verified},{merge:true}).then(function(){ toast('\u0413\u043E\u0442\u043E\u0432\u043E', true); delete flagCache[uid]; window.showUserProfile(uid); }); }));
        
        if(!x.scam){ ab.appendChild(mk('\u26A0\uFE0F \u041F\u043E\u0441\u0442\u0430\u0432\u0438\u0442\u044C \u0421\u041A\u0410\u041C', function(){ if(!confirm('\u041C\u0435\u0442\u043A\u0430 \u0421\u041A\u0410\u041C \u0421\u041D\u042F\u0422\u0410 \u041D\u0415 \u0411\u0423\u0414\u0415\u0422. \u041F\u0440\u043E\u0434\u043E\u043B\u0436\u0438\u0442\u044C?')) return; DB().collection('users').doc(uid).set({scam:true, scamAt:svt()},{merge:true}).then(function(){ toast('\u0421\u041A\u0410\u041C \u0432\u044B\u0434\u0430\u043D', true); delete flagCache[uid]; window.showUserProfile(uid); }); })); }
        else { var sp=document.createElement('span'); sp.style.cssText='font-size:11px;color:#ed4245;align-self:center;'; sp.textContent='\u0421\u041A\u0410\u041C \u043D\u0435\u0441\u043D\u0438\u043C\u0430\u0435\u043C\u0430\u044F'; ab.appendChild(sp); }
        ab.appendChild(mk((x.disabled?'\u267B\uFE0F \u0412\u0435\u0440\u043D\u0443\u0442\u044C':'\uD83D\uDC7B \u041F\u043E\u043C\u0435\u0442\u0438\u0442\u044C \u0443\u0434\u0430\u043B\u0451\u043D\u043D\u044B\u043C'), function(){ DB().collection('users').doc(uid).set({disabled:!x.disabled},{merge:true}).then(function(){ toast('\u0413\u043E\u0442\u043E\u0432\u043E', true); delete flagCache[uid]; window.showUserProfile(uid); }); }));
        wrap.appendChild(ab);
      }
      
      if(mine && badges.length){
        var eb=document.createElement('div'); eb.style.marginTop='8px';
        eb.innerHTML='<div style="font-size:12px;color:var(--text-secondary,#b5bac1);">\u041D\u0430\u0434\u0435\u0442\u044C \u0437\u043D\u0430\u0447\u043E\u043A:</div>';
        var row=document.createElement('div'); row.className='osx-row';
        var uniq={}; badges.forEach(function(b){ uniq[b]=1; });
        Object.keys(uniq).forEach(function(b){ var bt=document.createElement('button'); bt.className='osx-btn sec'; bt.style.fontSize='18px'; bt.textContent=b; bt.onclick=function(){ DB().collection('users').doc(uid).set({equipped:b},{merge:true}).then(function(){ toast('\u041D\u0430\u0434\u0435\u0442 '+b, true); window.showUserProfile(uid); }); }; row.appendChild(bt); });
        var clr=document.createElement('button'); clr.className='osx-btn sec'; clr.style.fontSize='12px'; clr.textContent='\u0421\u043D\u044F\u0442\u044C'; clr.onclick=function(){ DB().collection('users').doc(uid).set({equipped:''},{merge:true}).then(function(){ window.showUserProfile(uid); }); }; row.appendChild(clr);
        eb.appendChild(row); wrap.appendChild(eb);
      }
      box.querySelector('div').appendChild(wrap);
    }).catch(function(){});
  }

  function statCollectionForMain(){
    var mode; try{ mode=window.currentMode; }catch(e){}
    if(mode==='group' && window.currentGroupId) return { ref:DB().collection('groups').doc(window.currentGroupId).collection('messages'), title:'\u0433\u0440\u0443\u043F\u043F\u0435' };
    var cw=CHATWITH(); var u=ME();
    if(cw && u){ var id=[u.uid,cw].sort().join('_'); return { ref:DB().collection('chats').doc(id).collection('messages'), title:'\u0447\u0430\u0442\u0435' }; }
    return null;
  }
  function runStata(days, col){
    days = days>0 ? days : 7;
    if(!col){ col=statCollectionForMain(); }
    if(!col){ toast('\u041E\u0442\u043A\u0440\u043E\u0439\u0442\u0435 \u0447\u0430\u0442/\u0433\u0440\u0443\u043F\u043F\u0443/\u043A\u0430\u043D\u0430\u043B'); return; }
    var cutoff; try { cutoff=FB().firestore.Timestamp.fromMillis(Date.now()-days*86400000); } catch(e){ cutoff=new Date(Date.now()-days*86400000); }
    toast('\u0421\u0447\u0438\u0442\u0430\u044E \u0441\u0442\u0430\u0442\u0438\u0441\u0442\u0438\u043A\u0443\u2026');
    col.ref.where('timestamp','>=',cutoff).limit(4000).get().then(function(snap){
      var counts={}, names={}, total=0;
      snap.forEach(function(d){ var m=d.data(); var f=m.from; if(!f) return; counts[f]=(counts[f]||0)+1; total++; if(m.senderName) names[f]=m.senderName; });
      var arr=Object.keys(counts).map(function(k){ return { uid:k, n:counts[k] }; }).sort(function(a,b){ return b.n-a.n; });
      
      var need=arr.slice(0,15).filter(function(a){ return !names[a.uid]; });
      Promise.all(need.map(function(a){ return DB().collection('users').doc(a.uid).get().then(function(d){ if(d.exists){ var x=d.data(); names[a.uid]=x.displayName||x.username||'\u0423\u0447\u0430\u0441\u0442\u043D\u0438\u043A'; } }).catch(function(){}); })).then(function(){
        showStataModal(arr, names, days, total, col.title);
      });
    }).catch(function(e){ toast('\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C: '+e.message); });
  }
  function showStataModal(arr, names, days, total, title){
    var m=ensureModal('osxStataModal');
    var top=arr.slice(0,15);
    var medals=['\uD83E\uDD47','\uD83E\uDD48','\uD83E\uDD49'];
    var rows=top.map(function(a,i){ var nm=names[a.uid]||('id:'+a.uid.slice(0,6)); var pct=total?Math.round(a.n/total*100):0; return '<div class="osx-list-item"><span>'+(medals[i]||('<b>'+(i+1)+'.</b>'))+' '+esc(nm)+'</span><span><b>'+a.n+'</b> \u0441\u043E\u043E\u0431\u0449. \u00B7 '+pct+'%</span></div>'; }).join('') || '<div style="padding:10px;color:var(--text-muted,#888);">\u041D\u0435\u0442 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0439 \u0437\u0430 \u043F\u0435\u0440\u0438\u043E\u0434.</div>';
    m.querySelector('.osx-card').innerHTML='<div class="osx-row" style="justify-content:space-between;"><h3 style="margin:0;">\uD83D\uDCCA \u0421\u0442\u0430\u0442\u0438\u0441\u0442\u0438\u043A\u0430 \u0432 '+esc(title)+'</h3><button class="osx-btn sec" onclick="this.closest(\'.osx-modal\').classList.remove(\'active\')">\u2715</button></div>'+
      '<div style="color:var(--text-secondary,#b5bac1);font-size:13px;margin:4px 0 10px;">\u0417\u0430 \u043F\u043E\u0441\u043B\u0435\u0434\u043D\u0438\u0435 <b>'+days+'</b> \u0434\u043D. \u00B7 \u0432\u0441\u0435\u0433\u043E \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0439: <b>'+total+'</b></div>'+rows;
    m.classList.add('active');
  }

  (function(){
    var input=document.getElementById('messageInput');
    var btn=document.getElementById('sendBtn');
    function handleMaybeCommand(ev){
      if(!input) return false;
      var v=(input.value||'').trim();
      if(/^\/stata(\s|$)/i.test(v)){
        var mtc=v.match(/^\/stata\s+(\d+)/i); var days=mtc?parseInt(mtc[1],10):7;
        if(ev){ ev.preventDefault(); ev.stopImmediatePropagation(); }
        input.value='';
        runStata(days, null);
        return true;
      }
      return false;
    }
    if(input){ input.addEventListener('keydown', function(e){ if(e.key==='Enter' && !e.shiftKey){ if(handleMaybeCommand(e)) return; setTimeout(grantActivity,50); } }, true); }
    if(btn){ btn.addEventListener('click', function(e){ if(handleMaybeCommand(e)) return; setTimeout(grantActivity,50); }, true); }
  })();

  function ensureModal(id){
    var m=document.getElementById(id);
    if(!m){ m=document.createElement('div'); m.id=id; m.className='osx-modal'; m.innerHTML='<div class="osx-card"></div>'; document.body.appendChild(m); m.addEventListener('click', function(e){ if(e.target===m) m.classList.remove('active'); }); }
    return m;
  }

  var casinoTab='acc';
  function openCasino(){ if(!ME()){ toast('\u0412\u043E\u0439\u0434\u0438\u0442\u0435 \u0432 \u0430\u043A\u043A\u0430\u0443\u043D\u0442'); return; } ensureMyDefaults(); var m=ensureModal('osxCasinoModal'); renderCasino(); m.classList.add('active'); }
  function renderCasino(){
    var m=document.getElementById('osxCasinoModal'); if(!m) return;
    var card=m.querySelector('.osx-card');
    card.innerHTML='<div class="osx-cas-head"><div class="osx-cas-title">\uD83C\uDFAE \u0426\u0435\u043D\u0442\u0440</div><button class="osx-btn sec osx-cas-close" id="osxCasClose" title="\u0417\u0430\u043A\u0440\u044B\u0442\u044C" aria-label="\u0417\u0430\u043A\u0440\u044B\u0442\u044C">\u2715</button></div><div class="osx-cas-tabs">'+
      '<button class="osx-tabbtn'+(casinoTab==='acc'?' active':'')+'" data-t="acc">\uD83D\uDC64 \u0410\u043A\u043A\u0430\u0443\u043D\u0442</button>'+
      '<button class="osx-tabbtn'+(casinoTab==='play'?' active':'')+'" data-t="play">🛒 Магазин</button>'+
      '<button class="osx-tabbtn'+(casinoTab==='progress'?' active':'')+'" data-t="progress">🏅 Задания</button>'+
      '<button class="osx-tabbtn'+(casinoTab==='top'?' active':'')+'" data-t="top">🏆 Топ</button>'+
      '<button class="osx-tabbtn'+(casinoTab==='k1'?' active':'')+'" data-t="k1">🔗 100 K 1</button>'+
      '<button class="osx-tabbtn'+(casinoTab==='news'?' active':'')+'" data-t="news">📢 Новости</button>'+
      '</div><div id="osxCasBody" style="margin-top:12px;"></div>';
    card.querySelectorAll('.osx-tabbtn').forEach(function(b){ b.onclick=function(){ casinoTab=b.getAttribute('data-t'); renderCasino(); }; });
    card.querySelector('#osxCasClose').onclick=function(){ m.classList.remove('active'); };
    var body=document.getElementById('osxCasBody');
    if(casinoTab==='acc') renderAccountTab();
    else if(casinoTab==='play') renderPlayTab();
    else if(casinoTab==='top' && window.osxRenderTop) window.osxRenderTop(body,'xp');
    else if(casinoTab==='progress' && window.osxRenderProgress) window.osxRenderProgress(body);
    else if(casinoTab==='k1') render100K1Tab();
    else if(casinoTab==='news' && window.osxRenderNews) window.osxRenderNews(body);
    else renderPlayTab();
  }
  function renderAccountTab(){
    var body=document.getElementById('osxCasBody'); if(!body) return;
    getMy().then(function(x){
      var xp=x.xp||0, lvl=levelFromXp(xp), need=xpForNext(lvl), prog=Math.round((xp-(lvl*100))/100*100);
      var extras=Array.isArray(x.usernames)?x.usernames:[]; var maxEx=maxExtraUsernames(lvl);
      var html='<div style="font-size:15px;margin-bottom:6px;">\u0411\u0430\u043B\u0430\u043D\u0441: <b>'+coinFmt(x.coins||0)+'</b></div>'+
        '<div style="margin-bottom:4px;">\u0423\u0440\u043E\u0432\u0435\u043D\u044C <b>'+lvl+'</b> \u00B7 '+xp+'/'+need+' XP</div>'+
        '<div style="background:var(--bg-tertiary,#1e1f22);border-radius:8px;height:8px;overflow:hidden;margin-bottom:12px;"><div style="background:var(--accent,#5865f2);height:100%;width:'+Math.max(0,Math.min(100,prog))+'%;"></div></div>'+
        '<div class="osx-row" style="margin-bottom:12px;"><button class="osx-btn" id="osxDaily">\uD83C\uDF81 \u0415\u0436\u0435\u0434\u043D\u0435\u0432\u043D\u044B\u0439 \u0431\u043E\u043D\u0443\u0441</button>'+
        '<button class="osx-btn sec" id="osxFarm">\u26CF\uFE0F \u0424\u0430\u0440\u043C\u0438\u0442\u044C (+1)</button></div>'+
        '<div style="border-top:1px solid var(--border,#1f2023);padding-top:10px;"><div style="font-weight:700;margin-bottom:6px;">@username</div>'+
        '<div class="osx-row" style="margin-bottom:6px;"><input class="osx-input" id="osxNewPrimary" placeholder="\u041D\u043E\u0432\u044B\u0439 \u043E\u0441\u043D\u043E\u0432\u043D\u043E\u0439 @username" style="flex:1;"><button class="osx-btn" id="osxSetPrimary">\u0421\u043C\u0435\u043D\u0438\u0442\u044C</button></div>'+
        '<div style="font-size:12px;color:var(--text-secondary,#b5bac1);margin-bottom:6px;">\u0422\u0435\u043A\u0443\u0449\u0438\u0439: <b>@'+esc(x.username||'user')+'</b></div>';
      if(extras.length){ html+='<div style="font-size:12px;margin-bottom:4px;">\u0414\u043E\u043F. \u044E\u0437\u0435\u0440\u043D\u0435\u0439\u043C\u044B (\u043D\u0430\u0436\u043C\u0438\u0442\u0435 \u0447\u0442\u043E\u0431\u044B \u0441\u0434\u0435\u043B\u0430\u0442\u044C \u043E\u0441\u043D\u043E\u0432\u043D\u044B\u043C):</div><div class="osx-row" style="margin-bottom:6px;">'+extras.map(function(u){ return '<button class="osx-btn sec osxUseAlt" data-u="'+esc(u)+'" style="font-size:12px;">@'+esc(u)+'</button>'; }).join('')+'</div>'; }
      if(maxEx>0){ html+='<div class="osx-row"><input class="osx-input" id="osxExtra" placeholder="\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C @username ('+extras.length+'/'+maxEx+')" style="flex:1;"><button class="osx-btn sec" id="osxAddExtra" '+(extras.length>=maxEx?'disabled':'')+'>+</button></div>'; }
      else { html+='<div style="font-size:12px;color:var(--text-muted,#888);">\uD83D\uDD12 \u0414\u043E\u043F. \u044E\u0437\u0435\u0440\u043D\u0435\u0439\u043C \u2014 \u0441 10 \u0443\u0440\u043E\u0432\u043D\u044F</div>'; }
      html+='</div>';
      html+='<div style="border-top:1px solid var(--border,#1f2023);padding-top:10px;margin-top:10px;"><div style="font-weight:700;margin-bottom:4px;">\uD83C\uDFC5 \u041D\u0430\u0433\u0440\u0430\u0434\u044B</div><div style="font-size:12px;color:var(--text-muted,#888);margin-bottom:8px;">\u0423\u043F\u0440\u0430\u0432\u043B\u044F\u0439\u0442\u0435 \u043F\u043E\u043A\u0430\u0437\u043E\u043C \u0437\u043D\u0430\u0447\u043A\u043E\u0432 \u0432 \u0432\u0430\u0448\u0435\u043C \u043F\u0440\u043E\u0444\u0438\u043B\u0435.</div><button class="osx-btn sec" id="osxToggleRewards" style="font-size:12px;">'+(x.hideRewards?'\uD83D\uDC41\uFE0F \u041F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u0442\u044C \u043D\u0430\u0433\u0440\u0430\u0434\u044B':'\uD83D\uDE48 \u0421\u043A\u0440\u044B\u0442\u044C \u043D\u0430\u0433\u0440\u0430\u0434\u044B \u0438\u0437 \u043F\u0440\u043E\u0444\u0438\u043B\u044F')+'</button></div>';
      body.innerHTML=html;
      var __tr=body.querySelector('#osxToggleRewards'); if(__tr) __tr.onclick=function(){ var me=ME(); if(!me) return; DB().collection('users').doc(me.uid).set({ hideRewards: !x.hideRewards },{merge:true}).then(function(){ toast(x.hideRewards?'\u041D\u0430\u0433\u0440\u0430\u0434\u044B \u0432\u0438\u0434\u043D\u044B \u0432 \u043F\u0440\u043E\u0444\u0438\u043B\u0435':'\u041D\u0430\u0433\u0440\u0430\u0434\u044B \u0441\u043A\u0440\u044B\u0442\u044B', true); renderAccountTab(); }); };
      body.querySelector('#osxDaily').onclick=claimDaily;
      body.querySelector('#osxFarm').onclick=farmClick;
      body.querySelector('#osxSetPrimary').onclick=function(){ changePrimary(body.querySelector('#osxNewPrimary').value); };
      var ae=body.querySelector('#osxAddExtra'); if(ae) ae.onclick=function(){ addExtraUsername(body.querySelector('#osxExtra').value); };
      body.querySelectorAll('.osxUseAlt').forEach(function(b){ b.onclick=function(){ swapPrimary(b.getAttribute('data-u')); }; });
    });
  }
  function swapPrimary(alt){
    var u=ME(); if(!u) return;
    getMy().then(function(x){
      var extras=Array.isArray(x.usernames)?x.usernames.slice():[]; var old=x.username;
      var i=extras.indexOf(alt); if(i<0) return; extras.splice(i,1); if(old) extras.push(old);
      DB().collection('users').doc(u.uid).set({ username:alt, usernames:extras },{merge:true}).then(function(){ toast('\u2705 \u041E\u0441\u043D\u043E\u0432\u043D\u043E\u0439: @'+alt, true); try{var el=document.getElementById('usernameText'); if(el) el.innerText='@'+alt;}catch(e){} renderAccountTab(); });
    });
  }
  function claimDaily(){
    var r=myRef(); if(!r) return;
    r.get().then(function(d){ var x=d.data()||{}; var last=x.lastDaily?(x.lastDaily.toMillis?x.lastDaily.toMillis():new Date(x.lastDaily).getTime()):0;
      if(Date.now()-last < 20*3600000){ var left=Math.ceil((20*3600000-(Date.now()-last))/3600000); toast('\u23F3 \u0411\u043E\u043D\u0443\u0441 \u0447\u0435\u0440\u0435\u0437 ~'+left+' \u0447'); return; }
      var xp=(x.xp||0)+DAILY_XP; r.set({ coins:(x.coins||0)+DAILY_COIN, xp:xp, level:levelFromXp(xp), lastDaily:svt() },{merge:true}).then(function(){ toast('\uD83C\uDF81 +'+DAILY_COIN+' '+CUR.icon+' \u0438 +'+DAILY_XP+' XP', true); renderAccountTab(); });
    });
  }
  function farmClick(){ var r=myRef(); if(!r) return; r.get().then(function(d){ var x=d.data()||{}; var last=x.lastFarm?(x.lastFarm.toMillis?x.lastFarm.toMillis():new Date(x.lastFarm).getTime()):0; var CD=11*3600000; if(Date.now()-last<CD){ var left=Math.max(1,Math.ceil((CD-(Date.now()-last))/3600000)); toast('⏳ Фарм будет доступен через ~'+left+' ч'); return; } r.set({ coins:(x.coins||0)+1, lastFarm:svt() },{merge:true}).then(function(){ toast('⛏️ +1 '+CUR.icon, true); renderAccountTab(); }); }); }
  var EXCLUSIVE=['💎','🦄','🐉','👑','🌟','🔱','🏆','⚜️'];
  function renderExclusiveCase(body, x, lvl){ if(lvl<15||!body) return; var wrap=document.createElement('div'); wrap.style.cssText='margin-top:14px;padding-top:12px;border-top:1px solid var(--border-color,#23262f);'; if(x.exclusiveCaseOpened){ wrap.innerHTML='<div style="font-weight:700;margin-bottom:4px;">🎁 Эксклюзивный кейс</div><div style="font-size:12px;color:var(--text-muted,#888);">Уже открыт. Выпало: <b>'+esc(x.exclusiveCasePrize||'—')+'</b></div>'; } else { wrap.innerHTML='<div style="font-weight:700;margin-bottom:6px;">🎁 Эксклюзивный кейс (15 уровень)</div><div style="font-size:12px;color:var(--text-secondary,#a7adba);margin-bottom:8px;">Открывается только один раз. Внутри — редкий значок в профиль.</div><button class="osx-btn" id="osxOpenCase">🎁 Открыть кейс</button>'; } body.appendChild(wrap); var ob=document.getElementById('osxOpenCase'); if(ob) ob.onclick=openExclusiveCase; }
  function openExclusiveCase(){ var r=myRef(); if(!r) return; r.get().then(function(d){ var x=d.data()||{}; if(x.exclusiveCaseOpened){ toast('Кейс уже открыт'); return; } if(levelFromXp(x.xp||0)<15){ toast('Нужен 15 уровень'); return; } var prize=EXCLUSIVE[Math.floor(Math.random()*EXCLUSIVE.length)]; r.set({ exclusiveCaseOpened:true, exclusiveCasePrize:prize, badges:arrU(prize) },{merge:true}).then(function(){ toast('🎁 Из эксклюзивного кейса выпало: '+prize, true); renderPlayTab(); }); }); }

  function renderSpinTab(targetId){
    var body=document.getElementById(targetId||'osxCasBody'); if(!body) return;
    getMy().then(function(x){
      var lvl=levelFromXp(x.xp||0);
      if(!canRoulette(lvl)){ body.innerHTML='<div style="text-align:center;padding:20px;"><div style="font-size:40px;">\uD83D\uDD12</div><div>\u0420\u0443\u043B\u0435\u0442\u043A\u0430 \u043E\u0442\u043A\u0440\u044B\u0432\u0430\u0435\u0442\u0441\u044F \u0441 <b>1</b> \u0443\u0440\u043E\u0432\u043D\u044F.<br>\u0412\u0430\u0448 \u0443\u0440\u043E\u0432\u0435\u043D\u044C: '+lvl+'</div></div>'; return; }
      body.innerHTML='<div style="text-align:center;"><div style="margin-bottom:6px;">\u0411\u0430\u043B\u0430\u043D\u0441: <b>'+coinFmt(x.coins||0)+'</b></div>'+
        '<div class="osx-wheel" id="osxWheel">\u2753</div>'+
        '<button class="osx-btn" id="osxSpin">\uD83C\uDFB0 \u041A\u0440\u0443\u0442\u0438\u0442\u044C (\u2212'+SPIN_COST+' '+CUR.icon+')</button>'+
        '<div style="font-size:11px;color:var(--text-muted,#888);margin-top:10px;">\u0428\u0430\u043D\u0441\u044B: '+PRIZES.map(function(p){ return p.e; }).join(' ')+'</div></div>';
      body.querySelector('#osxSpin').onclick=function(){ doSpin(targetId); };
      renderExclusiveCase(body, x, lvl);
    });
  }
  var __spinning=false;
  function doSpin(tgt){
    if(__spinning) return; var r=myRef(); if(!r) return;
    r.get().then(function(d){ var x=d.data()||{}; if((x.coins||0)<SPIN_COST){ toast('\u041D\u0435 \u0445\u0432\u0430\u0442\u0430\u0435\u0442 '+CUR.icon); return; }
      __spinning=true; var btn=document.getElementById('osxSpin'); if(btn) btn.disabled=true;
      var wheel=document.getElementById('osxWheel'); var prize=rollPrize(); var ticks=0; var iv=setInterval(function(){ if(wheel) wheel.textContent=PRIZES[Math.floor(Math.random()*PRIZES.length)].e; ticks++; if(ticks>18){ clearInterval(iv); if(wheel) wheel.textContent=prize.e;
        r.set({ coins:(x.coins||0)-SPIN_COST, badges:arrU(prize.e) },{merge:true}).then(function(){ __spinning=false; toast('\uD83C\uDF89 \u0412\u044B\u043F\u0430\u043B \u0437\u043D\u0430\u0447\u043E\u043A '+prize.e+' (\u0446\u0435\u043D\u0430 ~'+prize.base+')', true); setTimeout(function(){ renderSpinTab(tgt); }, 1200); });
      } }, 80);
    });
  }

  function renderMarketTab(targetId){
    var body=document.getElementById(targetId||'osxCasBody'); if(!body) return;
    body.innerHTML='<div id="osxSellBox"></div><div style="border-top:1px solid var(--border,#1f2023);margin:12px 0;"></div><div style="font-weight:700;margin-bottom:6px;">\uD83D\uDED2 \u041B\u043E\u0442\u044B \u043D\u0430 \u043F\u0440\u043E\u0434\u0430\u0436\u0435 (\u0446\u0435\u043D\u0430 = \u00BD \u0431\u0430\u0437\u044B)</div><div id="osxMarketList">\u0417\u0430\u0433\u0440\u0443\u0437\u043A\u0430\u2026</div>';
    
    getMy().then(function(x){
      var badges=Array.isArray(x.badges)?x.badges:[]; var sb=document.getElementById('osxSellBox');
      if(!badges.length){ sb.innerHTML='<div style="font-size:12px;color:var(--text-muted,#888);">\u0423 \u0432\u0430\u0441 \u043D\u0435\u0442 \u0437\u043D\u0430\u0447\u043A\u043E\u0432 \u0434\u043B\u044F \u043F\u0440\u043E\u0434\u0430\u0436\u0438.</div>'; }
      else { var uniq={}; badges.forEach(function(b){ uniq[b]=(uniq[b]||0)+1; });
        sb.innerHTML='<div style="font-weight:700;margin-bottom:6px;">\u041F\u0440\u043E\u0434\u0430\u0442\u044C \u0437\u043D\u0430\u0447\u043E\u043A:</div><div class="osx-row">'+Object.keys(uniq).map(function(b){ return '<button class="osx-btn sec osxSell" data-b="'+b+'" style="font-size:16px;">'+b+' \u00D7'+uniq[b]+' \u2192 '+Math.floor(prizeBase(b)/2)+CUR.icon+'</button>'; }).join('')+'</div>';
        sb.querySelectorAll('.osxSell').forEach(function(btn){ btn.onclick=function(){ sellBadge(btn.getAttribute('data-b'), targetId); }; });
      }
    });
    
    DB().collection('market').limit(60).get().then(function(snap){
      var list=document.getElementById('osxMarketList'); var rows=[]; var me=ME();
      snap.forEach(function(d){ var l=d.data(); rows.push({id:d.id,l:l}); });
      if(!rows.length){ list.innerHTML='<div style="font-size:12px;color:var(--text-muted,#888);">\u041F\u043E\u043A\u0430 \u043D\u0435\u0442 \u043B\u043E\u0442\u043E\u0432.</div>'; return; }
      list.innerHTML=rows.map(function(o){ var mine=me&&o.l.seller===me.uid; return '<div class="osx-list-item"><span style="font-size:18px;">'+o.l.badge+' <span style="font-size:12px;color:var(--text-secondary,#b5bac1);">'+esc(o.l.sellerName||'')+'</span></span><span class="osx-row"><b>'+o.l.price+CUR.icon+'</b> '+(mine?'<button class="osx-btn sec osxUnlist" data-id="'+o.id+'">\u0421\u043D\u044F\u0442\u044C</button>':'<button class="osx-btn osxBuy" data-id="'+o.id+'">\u041A\u0443\u043F\u0438\u0442\u044C</button>')+'</span></div>'; }).join('');
      list.querySelectorAll('.osxBuy').forEach(function(b){ b.onclick=function(){ buyListing(b.getAttribute('data-id'), targetId); }; });
      list.querySelectorAll('.osxUnlist').forEach(function(b){ b.onclick=function(){ DB().collection('market').doc(b.getAttribute('data-id')).delete().then(function(){ renderMarketTab(targetId); }); }; });
    }).catch(function(e){ var l=document.getElementById('osxMarketList'); if(l) l.textContent='\u041E\u0448\u0438\u0431\u043A\u0430: '+e.message; });
  }
  function sellBadge(b, tgt){
    var u=ME(); if(!u) return; var price=Math.floor(prizeBase(b)/2);
    var r=myRef();
    r.get().then(function(d){ var x=d.data()||{}; var badges=Array.isArray(x.badges)?x.badges.slice():[]; var i=badges.indexOf(b); if(i<0){ toast('\u041D\u0435\u0442 \u0442\u0430\u043A\u043E\u0433\u043E \u0437\u043D\u0430\u0447\u043A\u0430'); return; } badges.splice(i,1);
      r.set({ badges:badges },{merge:true}).then(function(){
        DB().collection('market').add({ seller:u.uid, sellerName:(x.displayName||x.username||'User'), badge:b, price:price, createdAt:svt() }).then(function(){ toast('\uD83D\uDED2 \u0412\u044B\u0441\u0442\u0430\u0432\u043B\u0435\u043D\u043E \u0437\u0430 '+price+CUR.icon, true); renderMarketTab(tgt); });
      });
    });
  }
  function buyListing(id, tgt){
    var u=ME(); if(!u){ return; }
    DB().runTransaction(function(tx){
      var lref=DB().collection('market').doc(id); var bref=DB().collection('users').doc(u.uid);
      return tx.get(lref).then(function(ls){ if(!ls.exists) throw new Error('\u0423\u0436\u0435 \u043F\u0440\u043E\u0434\u0430\u043D\u043E'); var l=ls.data(); if(l.seller===u.uid) throw new Error('\u042D\u0442\u043E \u0432\u0430\u0448 \u043B\u043E\u0442'); var sref=DB().collection('users').doc(l.seller);
        return tx.get(bref).then(function(bs){ var b=bs.data()||{}; if((b.coins||0)<l.price) throw new Error('\u041D\u0435 \u0445\u0432\u0430\u0442\u0430\u0435\u0442 '+CUR.icon);
          return tx.get(sref).then(function(ss){ var s=ss.data()||{}; var bb=Array.isArray(b.badges)?b.badges.slice():[]; bb.push(l.badge);
            tx.update(bref,{ coins:(b.coins||0)-l.price, badges:bb }); tx.update(sref,{ coins:(s.coins||0)+l.price }); tx.delete(lref);
          });
        });
      });
    }).then(function(){ toast('\u2705 \u041A\u0443\u043F\u043B\u0435\u043D\u043E!', true); renderMarketTab(tgt); }).catch(function(e){ toast('\u26D4 '+e.message); });
  }

  function renderPlayTab(){
    var body=document.getElementById('osxCasBody'); if(!body) return;
    body.innerHTML='<div id="osxSpinSec"></div><div style="border-top:1px solid var(--border-color,#26282c);margin:14px 0;"></div><div id="osxMarketSec"></div>';
    renderSpinTab('osxSpinSec');
    renderMarketTab('osxMarketSec');
  }
  function render100K1Tab(){
    var body=document.getElementById('osxCasBody'); if(!body) return;
    body.innerHTML='<div style="text-align:center;padding:18px 8px;">'+
      '<div style="font-size:46px;">🔗</div>'+
      '<div style="font-size:20px;font-weight:800;margin:6px 0;">100 K 1</div>'+
      '<div style="color:var(--text-secondary,#b5bac1);font-size:13px;line-height:1.6;max-width:360px;margin:0 auto;">Отдельный проект <b>100 K 1</b>. Скоро начнётся разработка прототипной версии синхронизации <b>100 K 1 &amp; OSANTIX</b>: общий аккаунт, баланс и прогресс между приложениями.</div>'+
      '<div style="margin-top:14px;display:inline-block;background:var(--bg-tertiary,#1e1f22);border:1px solid var(--border-color,#26282c);border-radius:999px;padding:6px 14px;font-size:12px;color:var(--text-muted,#888);">🛠 Прототип в разработке</div>'+
      '</div>';
  }
  function openChannels(){ if(!ME()){ toast('\u0412\u043E\u0439\u0434\u0438\u0442\u0435'); return; } var m=ensureModal('osxChannelsModal'); renderChannels(); m.classList.add('active'); }
  function renderChannels(){
    var m=document.getElementById('osxChannelsModal'); if(!m) return; var card=m.querySelector('.osx-card');
    card.innerHTML='<div class="osx-row" style="justify-content:space-between;"><h3 style="margin:0;">\uD83D\uDCE2 \u041A\u0430\u043D\u0430\u043B\u044B</h3><button class="osx-btn sec" id="osxChClose">\u2715</button></div>'+
      '<div class="osx-row" style="margin:10px 0;"><input class="osx-input" id="osxChName" placeholder="\u041D\u0430\u0437\u0432\u0430\u043D\u0438\u0435 \u043D\u043E\u0432\u043E\u0433\u043E \u043A\u0430\u043D\u0430\u043B\u0430" style="flex:1;"><button class="osx-btn" id="osxChCreate">\u0421\u043E\u0437\u0434\u0430\u0442\u044C</button></div>'+
      '<div id="osxChList">\u0417\u0430\u0433\u0440\u0443\u0437\u043A\u0430\u2026</div>';
    card.querySelector('#osxChClose').onclick=function(){ m.classList.remove('active'); };
    card.querySelector('#osxChCreate').onclick=function(){ var n=(card.querySelector('#osxChName').value||'').trim(); if(n.length<2){ toast('\u041A\u043E\u0440\u043E\u0442\u043A\u043E\u0435 \u043D\u0430\u0437\u0432\u0430\u043D\u0438\u0435'); return; } var u=ME(); DB().collection('channels').add({ name:n, owner:u.uid, ownerName:(MEDATA().displayName||'User'), members:[u.uid], verified:false, scam:false, createdAt:svt() }).then(function(){ toast('\u2705 \u041A\u0430\u043D\u0430\u043B \u0441\u043E\u0437\u0434\u0430\u043D', true); renderChannels(); }); };
    DB().collection('channels').limit(80).get().then(function(snap){
      var list=card.querySelector('#osxChList'); var rows=[]; var u=ME();
      snap.forEach(function(d){ rows.push({id:d.id, c:d.data()}); });
      if(!rows.length){ list.innerHTML='<div style="font-size:12px;color:var(--text-muted,#888);">\u041F\u043E\u043A\u0430 \u043D\u0435\u0442 \u043A\u0430\u043D\u0430\u043B\u043E\u0432. \u0421\u043E\u0437\u0434\u0430\u0439\u0442\u0435 \u043F\u0435\u0440\u0432\u044B\u0439!</div>'; return; }
      list.innerHTML=rows.map(function(o){ var c=o.c; var member=(c.members||[]).indexOf(u.uid)>=0; var pref=(c.verified?'<span class="osx-chv" title="\u0412\u0435\u0440\u0438\u0444\u0438\u0446\u0438\u0440\u043E\u0432\u0430\u043D">\u2713</span>':'')+(c.scam?'<span class="osx-scam">\u0421\u041A\u0410\u041C</span> ':''); return '<div class="osx-list-item"><span>'+pref+'<b>'+esc(c.name)+'</b> <span style="font-size:11px;color:var(--text-muted,#888);">'+((c.members||[]).length)+' \u0443\u0447.</span></span><span class="osx-row"><button class="osx-btn osxChOpen" data-id="'+o.id+'">\u041E\u0442\u043A\u0440\u044B\u0442\u044C</button>'+(member?'':'<button class="osx-btn sec osxChJoin" data-id="'+o.id+'">\u0412\u0441\u0442\u0443\u043F\u0438\u0442\u044C</button>')+'</span></div>'; }).join('');
      list.querySelectorAll('.osxChJoin').forEach(function(b){ b.onclick=function(){ DB().collection('channels').doc(b.getAttribute('data-id')).set({ members:arrU(u.uid) },{merge:true}).then(function(){ toast('\u2705 \u0412\u044B \u0432 \u043A\u0430\u043D\u0430\u043B\u0435', true); renderChannels(); }); }; });
      list.querySelectorAll('.osxChOpen').forEach(function(b){ b.onclick=function(){ openChannelView(b.getAttribute('data-id')); }; });
    }).catch(function(e){ var l=card.querySelector('#osxChList'); if(l) l.textContent='\u041E\u0448\u0438\u0431\u043A\u0430: '+e.message; });
  }
  var chViewUnsub=null, chViewId=null;
  function openChannelView(id){
    chViewId=id; var m=ensureModal('osxChViewModal'); m.classList.add('active');
    if(chViewUnsub){ chViewUnsub(); chViewUnsub=null; }
    DB().collection('channels').doc(id).get().then(function(d){ if(!d.exists) return; var c=d.data(); var u=ME(); var canPost=(c.owner===u.uid)||isAdmin();
      var card=m.querySelector('.osx-card');
      card.innerHTML='<div class="osx-row" style="justify-content:space-between;"><h3 style="margin:0;">'+(c.verified?'<span class="osx-chv">\u2713</span>':'')+(c.scam?'<span class="osx-scam">\u0421\u041A\u0410\u041C</span> ':'')+esc(c.name)+'</h3><button class="osx-btn sec" id="osxChvClose">\u2715</button></div>'+
        '<div class="osx-row" style="margin:6px 0;">'+(isAdmin()?'<button class="osx-btn sec" id="osxChVerify">'+(c.verified?'\u2796 \u0421\u043D\u044F\u0442\u044C \u0433\u0430\u043B\u043E\u0447\u043A\u0443':'\u2713 \u0412\u0435\u0440\u0438\u0444\u0438\u0446\u0438\u0440\u043E\u0432\u0430\u0442\u044C')+'</button>'+(c.scam?'':'<button class="osx-btn sec" id="osxChScam">\u26A0\uFE0F \u0421\u041A\u0410\u041C</button>'):'')+'<button class="osx-btn sec" id="osxChStata">\uD83D\uDCCA /stata</button></div>'+
        '<div id="osxChMsgs" style="max-height:48vh;overflow:auto;background:var(--bg-tertiary,#1e1f22);border-radius:8px;padding:8px;margin-bottom:8px;"></div>'+
        (canPost?'<div class="osx-row"><input class="osx-input" id="osxChInput" placeholder="\u0421\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0435 \u0438\u043B\u0438 /stata 7" style="flex:1;"><button class="osx-btn" id="osxChSend">\u2191</button></div>':'<div style="font-size:12px;color:var(--text-muted,#888);">\u0422\u043E\u043B\u044C\u043A\u043E \u0432\u043B\u0430\u0434\u0435\u043B\u0435\u0446/\u0430\u0434\u043C\u0438\u043D \u043C\u043E\u0436\u0435\u0442 \u043F\u0438\u0441\u0430\u0442\u044C.</div>');
      card.querySelector('#osxChvClose').onclick=function(){ if(chViewUnsub){chViewUnsub();chViewUnsub=null;} m.classList.remove('active'); };
      var vb=card.querySelector('#osxChVerify'); if(vb) vb.onclick=function(){ DB().collection('channels').doc(id).set({verified:!c.verified},{merge:true}).then(function(){ openChannelView(id); }); };
      var scb=card.querySelector('#osxChScam'); if(scb) scb.onclick=function(){ if(!confirm('\u041C\u0435\u0442\u043A\u0430 \u0421\u041A\u0410\u041C \u043D\u0435\u0441\u043D\u0438\u043C\u0430\u0435\u043C\u0430. \u041F\u0440\u043E\u0434\u043E\u043B\u0436\u0438\u0442\u044C?')) return; DB().collection('channels').doc(id).set({scam:true},{merge:true}).then(function(){ openChannelView(id); }); };
      card.querySelector('#osxChStata').onclick=function(){ var inp=card.querySelector('#osxChInput'); var days=7; if(inp){ var mm=(inp.value||'').match(/(\d+)/); if(mm) days=parseInt(mm[1],10); } runStata(days, { ref:DB().collection('channels').doc(id).collection('messages'), title:'\u043A\u0430\u043D\u0430\u043B\u0435 \u00AB'+(c.name)+'\u00BB' }); };
      var send=card.querySelector('#osxChSend'); var input=card.querySelector('#osxChInput');
      function doSend(){ var v=(input.value||'').trim(); if(!v) return; if(/^\/stata(\s|$)/i.test(v)){ var mm=v.match(/(\d+)/); runStata(mm?parseInt(mm[1],10):7, { ref:DB().collection('channels').doc(id).collection('messages'), title:'\u043A\u0430\u043D\u0430\u043B\u0435 \u00AB'+(c.name)+'\u00BB' }); input.value=''; return; } input.value=''; DB().collection('channels').doc(id).collection('messages').add({ from:u.uid, senderName:(MEDATA().displayName||'User'), text:v, timestamp:svt() }).then(function(){ DB().collection('channels').doc(id).set({ lastMessage:v, updatedAt:svt() },{merge:true}); grantActivity(); }); }
      if(send) send.onclick=doSend; if(input) input.addEventListener('keydown', function(e){ if(e.key==='Enter'){ doSend(); } });
      chViewUnsub=DB().collection('channels').doc(id).collection('messages').orderBy('timestamp','desc').limit(80).onSnapshot(function(snap){ var box=card.querySelector('#osxChMsgs'); if(!box) return; var arr=[]; snap.forEach(function(d){ arr.push(d.data()); }); arr.reverse(); box.innerHTML=arr.map(function(m2){ return '<div style="margin-bottom:6px;"><b style="font-size:12px;color:var(--accent,#5865f2);">'+esc(m2.senderName||'')+'</b><div>'+esc(m2.text||'')+'</div></div>'; }).join('')||'<div style="color:var(--text-muted,#888);font-size:12px;">\u041F\u0443\u0441\u0442\u043E.</div>'; box.scrollTop=box.scrollHeight; });
    });
  }

  (function(){
    var row=document.querySelector('.tab-btn'); var parent=row?row.parentNode:null; if(!parent) return;
    if(document.getElementById('osxTabCasino')) return;
    var b1=document.createElement('button'); b1.id='osxTabCasino'; b1.className='tab-btn'; b1.innerHTML='<i class="fas fa-gamepad"></i> \u0426\u0435\u043D\u0442\u0440'; b1.style.flex='0 0 auto';
    b1.addEventListener('click', function(e){ e.preventDefault(); e.stopImmediatePropagation(); openCasino(); }, true);
    var b2=document.createElement('button'); b2.id='osxTabChannels'; b2.className='tab-btn'; b2.innerHTML='<i class="fas fa-bullhorn"></i> \u041A\u0430\u043D\u0430\u043B\u044B'; b2.style.flex='0 0 auto';
    b2.addEventListener('click', function(e){ e.preventDefault(); e.stopImmediatePropagation(); openChannels(); }, true);
    var __first=parent.querySelector('.tab-btn'); if(__first&&__first.nextSibling){ parent.insertBefore(b2,__first.nextSibling); } else { parent.appendChild(b2); } parent.appendChild(b1);
  })();

  var initTries=0;
  var initIv=setInterval(function(){ initTries++; if(ME()){ clearInterval(initIv); try{ ensureMyDefaults(); }catch(e){} } else if(initTries>60){ clearInterval(initIv); } }, 1000);

  window.osxOpenCasino=openCasino;
  window.osxOpenChannels=openChannels;
  window.osxRunStata=function(d){ runStata(d||7,null); };
  console.log('[OSANTIX] ext3 (beta 0.2) loaded');
})();
