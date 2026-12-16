/* OSANTIX · Расширения 4: достижения, квесты, топ, подарки, новости
   Модуль выделен из основного скрипта без изменения логики. */
(function(){
  if (window.__osxExt4Loaded) return;
  window.__osxExt4Loaded = true;

  var ADMIN_EMAILS = ['byeqweriq@gmail.com','mrosantium@gmail.com','playnik048@gmail.com'];

  function DB(){ try { return db; } catch(e){ try { return firebase.firestore(); } catch(e2){ return null; } } }
  function AU(){ try { return auth; } catch(e){ try { return firebase.auth(); } catch(e2){ return null; } } }
  function FB(){ try { return firebase; } catch(e){ return null; } }
  function uid(){ try { var a=AU(); return a && a.currentUser ? a.currentUser.uid : null; } catch(e){ return null; } }
  function myEmail(){ try { var a=AU(); return a && a.currentUser ? (a.currentUser.email||'').toLowerCase() : ''; } catch(e){ return ''; } }
  function isAdmin(){ return ADMIN_EMAILS.indexOf(myEmail()) !== -1; }
  function toast(m, ok){ try { showToast(m, ok); } catch(e){ try { console.log('[osx]', m); } catch(_){} } }
  function esc(s){ try { return escapeHtml(String(s==null?'':s)); } catch(e){ return String(s==null?'':s).replace(/[<>&"]/g,''); } }
  function FV(){ try { return firebase.firestore.FieldValue; } catch(e){ return null; } }
  function lvlOf(x){ x=x||{}; return (x.level!=null) ? x.level : Math.floor((x.xp||0)/100); }
  var CUR = { name:'Pro100 Coin', icon:'🪙' };
  var today = function(){ return new Date().toISOString().slice(0,10); };
  function LSget(k,d){ try { var v=localStorage.getItem(k); return v==null?d:v; } catch(e){ return d; } }
  function LSset(k,v){ try { localStorage.setItem(k,v); } catch(e){} }

  var ACH = [
    { id:'welcome', ic:'👋', n:'Добро пожаловать', d:'Создать аккаунт', ok:function(x){ return true; } },
    { id:'lvl5',  ic:'🌱', n:'Освоился',      d:'Достичь 5 уровня',  ok:function(x){ return lvlOf(x)>=5; } },
    { id:'lvl10', ic:'⭐', n:'Ветеран',       d:'Достичь 10 уровня', ok:function(x){ return lvlOf(x)>=10; } },
    { id:'lvl15', ic:'👑', n:'Легенда',       d:'Достичь 15 уровня', ok:function(x){ return lvlOf(x)>=15; } },
    { id:'rich',  ic:'💰', n:'Богач',         d:'Накопить 1000 '+CUR.name, ok:function(x){ return (x.coins||0)>=1000; } },
    { id:'coll',  ic:'🎁', n:'Коллекционер',  d:'Собрать 5 значков', ok:function(x){ return (Array.isArray(x.badges)?x.badges.length:0)>=5; } },
    { id:'verif', ic:'✅', n:'Проверенный',   d:'Получить галочку',  ok:function(x){ return !!x.verified; } },
    { id:'social',ic:'🤝', n:'Меценат',       d:'Перевести монеты другому', ok:function(x){ return !!x.hasGifted; } }
  ];
  function syncAchievements(x, ref){
    try {
      var have = Array.isArray(x.achievements) ? x.achievements.slice() : [];
      var earned = [];
      ACH.forEach(function(a){ try { if (a.ok(x) && have.indexOf(a.id)===-1) earned.push(a.id); } catch(e){} });
      if (earned.length && ref && FV()){
        ref.set({ achievements: FV().arrayUnion.apply(null, earned) }, { merge:true });
        var names = earned.map(function(id){ var a=ACH.filter(function(z){return z.id===id;})[0]; return a?a.ic+' '+a.n:id; });
        toast('🏆 Новое достижение: '+names.join(', '), true);
      }
      return have.concat(earned);
    } catch(e){ return Array.isArray(x.achievements)?x.achievements:[]; }
  }

  function msgKey(){ return 'osx_q_msg_'+uid()+'_'+today(); }
  function topKey(){ return 'osx_q_top_'+uid()+'_'+today(); }
  function claimKey(qid){ return 'osx_q_claim_'+uid()+'_'+today()+'_'+qid; }
  function bumpMsgCount(){ try { var k=msgKey(); var n=parseInt(LSget(k,'0'),10)||0; LSset(k, String(n+1)); } catch(e){} }
  var QUESTS = [
    { id:'login', ic:'📅', n:'Ежедневный вход',        rew:0.5, goal:1, prog:function(){ return 1; } },
    { id:'msg',   ic:'💬', n:'Отправить 10 сообщений', rew:2, goal:10, prog:function(){ return parseInt(LSget(msgKey(),'0'),10)||0; } },
    { id:'top',   ic:'🏆', n:'Заглянуть в Топ',        rew:1, goal:1, once:true, prog:function(){ return LSget(topKey(),'')==='1'?1:0; } }
  ];
  function qKey(q){ return q.once ? ('osx_q_once_'+uid()+'_'+q.id) : claimKey(q.id); }
  function claimQuest(q){
    try {
      if (LSget(qKey(q),'')==='1'){ toast(q.once?'Уже выполнено':'Уже получено сегодня', false); return; }
      if (q.prog() < q.goal){ toast('Задание ещё не выполнено', false); return; }
      var u=uid(); if(!u||!FV()) return;
      DB().collection('users').doc(u).set({ coins: FV().increment(q.rew) }, { merge:true }).then(function(){
        LSset(qKey(q),'1');
        toast('+'+q.rew+' '+CUR.icon+' за «'+q.n+'»', true);
        var c=document.getElementById('osxCasBody'); if(c) renderProgress(c);
      });
    } catch(e){ toast('Ошибка', false); }
  }

  function resolveUser(name){
    var n=String(name||'').replace(/^@/,'').trim().toLowerCase();
    var d=DB();
    return d.collection('users').where('username','==',n).limit(1).get().then(function(s){
      if(!s.empty) return s.docs[0];
      return d.collection('users').where('usernames','array-contains',n).limit(1).get().then(function(s2){
        return s2.empty ? null : s2.docs[0];
      });
    });
  }

  function giftCoins(targetUid, targetName){
    var amtStr = window.prompt('Сколько '+CUR.name+' перевести пользователю '+targetName+'?', '10');
    if (amtStr==null) return;
    var amt = Math.floor(Number(amtStr));
    if (!(amt>0)){ toast('Некорректная сумма', false); return; }
    var me = uid(); if(!me){ return; }
    if (me===targetUid){ toast('Нельзя перевести самому себе', false); return; }
    var d=DB(), fv=FV();
    var meRef=d.collection('users').doc(me), toRef=d.collection('users').doc(targetUid);
    d.runTransaction(function(tx){
      return tx.get(meRef).then(function(ms){
        return tx.get(toRef).then(function(ts){
          var mc=(ms.data()||{}).coins||0;
          if (mc < amt) throw new Error('Недостаточно '+CUR.name);
          tx.set(meRef, { coins: fv.increment(-amt), hasGifted:true }, { merge:true });
          tx.set(toRef, { coins: fv.increment(amt) }, { merge:true });
        });
      });
    }).then(function(){
      toast('Переведено '+amt+' '+CUR.icon+' → '+targetName, true);
      var c=document.getElementById('osxCasBody'); if(c && c.getAttribute('data-tab')==='top') renderTop(c, c.getAttribute('data-mode')||'xp');
    }).catch(function(e){ toast(e&&e.message?e.message:'Ошибка перевода', false); });
  }

  function postAnnouncement(){
    var t=document.getElementById('osxNewsInput'); if(!t) return;
    var text=(t.value||'').trim(); if(!text){ toast('Пустое объявление', false); return; }
    var fv=FV();
    DB().collection('announcements').add({ text:text, author:myEmail(), ts: fv?fv.serverTimestamp():Date.now() }).then(function(){
      t.value=''; toast('Объявление опубликовано', true);
      var c=document.getElementById('osxCasBody'); if(c) renderNews(c);
    }).catch(function(){ toast('Ошибка публикации', false); });
  }
  function checkNewAnnouncements(){
    try {
      DB().collection('announcements').orderBy('ts','desc').limit(1).get().then(function(s){
        if (s.empty) return;
        var doc=s.docs[0], data=doc.data()||{};
        var ts = data.ts && data.ts.toMillis ? data.ts.toMillis() : (typeof data.ts==='number'?data.ts:0);
        var seen = parseInt(LSget('osx_news_seen_'+uid(),'0'),10)||0;
        if (ts>seen){ toast('📢 Новое объявление от админов — открой Центр', true); }
      });
    } catch(e){}
  }

  function renderTop(c, mode){
    mode = mode||'xp';
    c.setAttribute('data-tab','top'); c.setAttribute('data-mode',mode);
    LSset(topKey(),'1');
    c.innerHTML = '<div class="osx-seg">'+
      '<button class="osx-seg-b '+(mode==='xp'?'on':'')+'" data-m="xp">По уровню</button>'+
      '<button class="osx-seg-b '+(mode==='coins'?'on':'')+'" data-m="coins">По монетам</button></div>'+
      '<div id="osxTopList" class="osx-list">Загрузка…</div>';
    c.querySelectorAll('.osx-seg-b').forEach(function(b){ b.addEventListener('click', function(){ renderTop(c, b.getAttribute('data-m')); }); });
    var field = mode==='coins' ? 'coins' : 'xp';
    DB().collection('users').orderBy(field,'desc').limit(50).get().then(function(s){
      var rows=[], i=0, me=uid();
      s.forEach(function(doc){
        var x=doc.data()||{};
        if (x.disabled || x.deleted) return;
        i++;
        var nm = esc(x.displayName || x.username || 'Без имени');
        var medal = i===1?'🥇':i===2?'🥈':i===3?'🥉':('#'+i);
        var topCls = i<=3 ? ' top'+i : '';
        var val = field==='coins' ? ((x.coins||0)+' '+CUR.icon) : ('ур. '+lvlOf(x));
        var v = x.verified ? ' <span class="osx-vmark">✓</span>' : '';
        var sc = x.scam ? ' <span class="osx-scam">СКАМ</span>' : '';
        var gift = (doc.id!==me) ? '<button class="osx-gift" data-uid="'+doc.id+'" data-nm="'+esc(nm)+'">🎁</button>' : '';
        rows.push('<div class="osx-toprow'+topCls+'"><span class="osx-rank">'+medal+'</span><span class="osx-nm">'+nm+v+sc+'</span><span class="osx-val">'+val+'</span>'+gift+'</div>');
      });
      var el=document.getElementById('osxTopList'); if(!el) return;
      el.innerHTML = rows.length ? rows.join('') : '<div class="osx-empty">Пусто</div>';
      el.querySelectorAll('.osx-gift').forEach(function(b){ b.addEventListener('click', function(){ giftCoins(b.getAttribute('data-uid'), b.getAttribute('data-nm')); }); });
    }).catch(function(e){ var el=document.getElementById('osxTopList'); if(el) el.innerHTML='<div class="osx-empty">Не удалось загрузить топ</div>'; });
  }

  function renderAchievements(c){
    c.setAttribute('data-tab','ach');
    var u=uid(); if(!u){ c.innerHTML='<div class="osx-empty">Войдите в аккаунт</div>'; return; }
    var ref=DB().collection('users').doc(u);
    ref.get().then(function(d){
      var x=d.data()||{};
      var have = syncAchievements(x, ref);
      var head = '';
      var cards = ACH.map(function(a){
        var got = have.indexOf(a.id)!==-1;
        return '<div class="osx-ach '+(got?'got':'')+'"><span class="osx-ach-ic">'+a.ic+'</span><div><b>'+esc(a.n)+'</b><br><small>'+esc(a.d)+'</small></div><span class="osx-ach-st">'+(got?'✅':'🔒')+'</span></div>';
      }).join('');
      c.innerHTML = head + '<div class="osx-list">'+cards+'</div>';
      var sb=document.getElementById('osxStatusSave');
      if(sb) sb.addEventListener('click', function(){
        var inp=document.getElementById('osxStatusInp');
        var v=((inp&&inp.value)||'').trim().slice(0,80);
        ref.set({ statusText:v }, { merge:true }).then(function(){ toast('Статус обновлён', true); });
      });
    });
  }

  function renderQuests(c){
    c.setAttribute('data-tab','quests');
    var rows = QUESTS.filter(function(q){ return !(q.once && LSget(qKey(q),'')==='1'); }).map(function(q){
      var p=Math.min(q.prog(), q.goal), done=p>=q.goal, claimed=LSget(qKey(q),'')==='1';
      var pct=Math.round(p/q.goal*100);
      var btn = claimed ? '<span class="osx-done">'+(q.once?'Выполнено':'Получено')+'</span>' : (done ? '<button class="osx-claim" data-q="'+q.id+'">Забрать +'+q.rew+' '+CUR.icon+'</button>' : '<span class="osx-prog">'+p+'/'+q.goal+'</span>');
      return '<div class="osx-quest"><span class="osx-ach-ic">'+q.ic+'</span><div style="flex:1"><b>'+esc(q.n)+'</b><div class="osx-bar"><i style="width:'+pct+'%"></i></div></div>'+btn+'</div>';
    }).join('');
    c.innerHTML = '<div class="osx-card">Выполняй задания и получай '+CUR.name+'. Ежедневные сбрасываются раз в день.</div><div class="osx-list">'+rows+'</div>';
    c.querySelectorAll('.osx-claim').forEach(function(b){ b.addEventListener('click', function(){ var q=QUESTS.filter(function(z){return z.id===b.getAttribute('data-q');})[0]; if(q) claimQuest(q); }); });
  }

  function renderProgress(c){
    c.setAttribute('data-tab','progress');
    c.innerHTML='<div id="osxQuestsSec"></div><div style="border-top:1px solid var(--border-color,#26282c);margin:14px 0;"></div><div id="osxAchSec"></div>';
    var qs=document.getElementById('osxQuestsSec'); if(qs) renderQuests(qs);
    var as=document.getElementById('osxAchSec'); if(as) renderAchievements(as);
  }
  function renderNews(c){
    c.setAttribute('data-tab','news');
    var admin = isAdmin();
    var box = admin ? '<div class="osx-card"><textarea id="osxNewsInput" placeholder="Новое объявление для всех" rows="2"></textarea><button id="osxNewsPost">Опубликовать</button></div>' : '';
    var pinned = '<div class="osx-news" style="border:1px solid var(--accent,#5865f2);"><div>📌 Скоро начнётся разработка прототипной версии синхронизации <b>100 K 1 &amp; OSANTIX</b>.</div><small>OSANTIX · закреплено</small></div>';
    c.innerHTML = box + pinned + '<div id="osxNewsList" class="osx-list">Загрузка…</div>';
    if(admin){ var pb=document.getElementById('osxNewsPost'); if(pb) pb.addEventListener('click', postAnnouncement); }
    DB().collection('announcements').orderBy('ts','desc').limit(30).get().then(function(s){
      var rows=[], newest=0;
      s.forEach(function(doc){
        var a=doc.data()||{};
        var ts=a.ts&&a.ts.toMillis?a.ts.toMillis():(typeof a.ts==='number'?a.ts:0);
        if(ts>newest) newest=ts;
        var when = ts ? new Date(ts).toLocaleString('ru-RU') : '';
        rows.push('<div class="osx-news"><div>'+esc(a.text)+'</div><small>'+esc(a.author||'админ')+' · '+when+'</small></div>');
      });
      var el=document.getElementById('osxNewsList'); if(el) el.innerHTML = rows.length?rows.join(''):'<div class="osx-empty">Объявлений пока нет</div>';
      if(newest) LSset('osx_news_seen_'+uid(), String(newest));
    }).catch(function(){ var el=document.getElementById('osxNewsList'); if(el) el.innerHTML='<div class="osx-empty">Не удалось загрузить</div>'; });
  }

  window.osxRenderTop = renderTop; window.osxRenderProgress = renderProgress; window.osxRenderNews = renderNews;

  function hookMsgCount(){
    try {
      document.addEventListener('keydown', function(e){
        if (e.key==='Enter' && !e.shiftKey && e.target && e.target.id==='messageInput'){
          var v=(e.target.value||'').trim();
          if (v && v.charAt(0)!=='/') bumpMsgCount();
        }
      }, true);
      document.addEventListener('click', function(e){
        var t=e.target.closest ? e.target.closest('#sendBtn') : null;
        if (t){ var mi=document.getElementById('messageInput'); var v=mi?(mi.value||'').trim():''; if(v && v.charAt(0)!=='/') bumpMsgCount(); }
      }, true);
    } catch(e){}
  }

  function hookProfile(){
    try {
      if (typeof window.showUserProfile !== 'function') return;
      var orig = window.showUserProfile;
      window.showUserProfile = function(targetUid){
        var r = orig.apply(this, arguments);
        try {
          setTimeout(function(){
            var cont=document.getElementById('viewProfileContent'); if(!cont) return;
            if (document.getElementById('osxExt4Prof')) return;
            var u = targetUid || (arguments[0]);
            if(!u) return;
            DB().collection('users').doc(u).get().then(function(d){
              var x=d.data()||{}; if(document.getElementById('osxExt4Prof')) return;
              var have=Array.isArray(x.achievements)?x.achievements:[];
              var got=ACH.filter(function(a){ return have.indexOf(a.id)!==-1; });
              var chips=got.map(function(a){ return '<span title="'+esc(a.n)+'" style="font-size:18px;margin-right:4px">'+a.ic+'</span>'; }).join('');
              var html='<div id="osxExt4Prof" style="margin-top:12px;padding-top:12px;border-top:1px solid rgba(255,255,255,.1)">';
              if (x.statusText) html+='<div style="color:#9aa;margin-bottom:6px">💬 '+esc(x.statusText)+'</div>';
              html+='<div><b>Достижения:</b> '+(chips||'<span style="color:#888">пока нет</span>')+'</div></div>';
              cont.insertAdjacentHTML('beforeend', html);
            });
          }, 120);
        } catch(e){}
        return r;
      };
    } catch(e){}
  }

  function init(){
    hookMsgCount(); hookProfile();
    setTimeout(function(){ if(uid()) checkNewAnnouncements(); }, 3500);
  }
  if (document.readyState==='loading') document.addEventListener('DOMContentLoaded', function(){ setTimeout(init, 900); });
  else setTimeout(init, 900);
  try { if(AU()) AU().onAuthStateChanged && AU().onAuthStateChanged(function(){ setTimeout(function(){ if(uid()) checkNewAnnouncements(); }, 2500); }); } catch(e){}

})();
