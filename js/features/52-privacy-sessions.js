/* OSANTIX · Панели «Приватность и призрак» и «Устройства и сессии»
   Фича-модуль (блок патча). */
(function(){
 if(window.__osxSafePrivacySessionsSettings) return; window.__osxSafePrivacySessionsSettings=true;
 const $=id=>document.getElementById(id);
 const LS={get(k,d){try{return localStorage.getItem(k)??d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
 function uid(){try{return (window.currentUser||currentUser||{}).uid||'anon'}catch(e){return'anon'}}
 function me(){try{return window.currentUser||currentUser}catch(e){return null}}
 function dbx(){try{return window.db||db}catch(e){return null}}
 function key(k){return 'osx_privacy_'+uid()+'_'+k}
 const def={ghost:'0',ghostTyping:'0',ghostSilentSend:'1',lastSeen:'all',avatar:'all',calls:'all',messages:'all',bio:'all'};
 function get(k){return LS.get(key(k),def[k]||'all')} function set(k,v){LS.set(key(k),v)}
 function q(s){return document.querySelector(s)}
 function settingsReady(){let m=$('settingsModal'); if(!m) return null; return {m,nav:m.querySelector('.osx-set-nav'),body:m.querySelector('.osx-set-body')};}
 function panel(cat){let r=settingsReady(); if(!r||!r.body)return null; return r.body.querySelector('.osx-set-panel[data-cat="'+cat+'"]');}
 function addNavPanel(cat,icon,title){
   let r=settingsReady(); if(!r||!r.nav||!r.body) return null;
   let p=panel(cat);
   if(!p){p=document.createElement('div');p.className='osx-set-panel';p.dataset.cat=cat;r.body.appendChild(p)}
   let b=r.nav.querySelector('button[data-cat="'+cat+'"]');
   if(!b){b=document.createElement('button');b.dataset.cat=cat;b.innerHTML='<span style="width:20px;text-align:center;">'+icon+'</span> '+title;r.nav.appendChild(b)}
   if(!b.__safeWire){b.__safeWire=1;b.onclick=function(){r.body.querySelectorAll('.osx-set-panel').forEach(x=>x.classList.toggle('active',x===p));r.nav.querySelectorAll('button').forEach(x=>x.classList.toggle('active',x===b));};}
   return p;
 }
 function chk(k,t,d){return '<div class="osx-setting-row"><div><label>'+t+'</label><small>'+d+'</small></div><label class="osx-live-switch"><input data-pchk="'+k+'" type="checkbox"><span></span></label></div>'}
 function sel(k,t){return '<div class="osx-setting-row"><div><label>'+t+'</label><small>Все / контакты / никто</small></div><select data-psel="'+k+'"><option value="all">Все</option><option value="contacts">Контакты</option><option value="none">Никто</option></select></div>'}
 function ensurePrivacy(){
   let p=panel('privacy'); if(!p) return;
   if($('osxPrivacyFullBlock')) return;
   let d=document.createElement('div'); d.id='osxPrivacyFullBlock'; d.className='osx-settings-card';
   d.innerHTML='<h4>🛡️ Приватность и режим призрака</h4>'+chk('ghost','Режим призрака','Вы выглядите не в сети')+chk('ghostTyping','Показывать индикацию печати','Если выключено — при призраке не отправляет typing')+chk('ghostSilentSend','Тихая отправка','Сообщения отправляются без обновления времени посещения')+sel('lastSeen','Время посещения')+sel('avatar','Кто видит аватар')+sel('calls','Кто может звонить')+sel('messages','Кто может писать')+sel('bio','Кто видит био');
   p.insertBefore(d,p.firstChild);
   d.querySelectorAll('[data-pchk]').forEach(i=>{let k=i.dataset.pchk;i.checked=get(k)==='1';i.onchange=()=>{set(k,i.checked?'1':'0');document.body.classList.toggle('tg-ghost',get('ghost')==='1')}});
   d.querySelectorAll('[data-psel]').forEach(s=>{let k=s.dataset.psel;s.value=get(k);s.onchange=()=>set(k,s.value)});
 }
 function sid(){let k='osx_session_id';let v=LS.get(k,'');if(!v){v='s_'+Math.random().toString(36).slice(2)+Date.now().toString(36);LS.set(k,v)}return v}
 function deviceInfo(){let ua=navigator.userAgent;return {name:/Mobile|Android/i.test(ua)?'Mobile device':'Desktop',ua,platform:navigator.platform||'',lang:navigator.language||'',tz:Intl.DateTimeFormat().resolvedOptions().timeZone||'',lastSeen:Date.now()}}
 function touchSession(){let d=dbx(),u=me(); if(!d||!u)return; try{d.collection('users').doc(u.uid).collection('sessions').doc(sid()).set(deviceInfo(),{merge:true})}catch(e){}}
 function loadSessions(){let box=$('osxSessionsList'),d=dbx(),u=me(); if(!box)return; if(!d||!u){box.textContent='Нет активной сессии';return} box.textContent='Загрузка…'; touchSession(); d.collection('users').doc(u.uid).collection('sessions').get().then(s=>{box.innerHTML=''; if(s.empty){box.textContent='Сессии не найдены';return} s.forEach(doc=>{let x=doc.data()||{},cur=doc.id===sid();let el=document.createElement('div');el.className='osx-session';el.innerHTML='<div class="ic">'+(/Desktop/i.test(x.name)?'💻':'🤖')+'</div><div><b>'+(x.name||'Устройство')+(cur?' · это устройство':'')+'</b><span>'+(x.platform||'')+' · '+(x.lang||'')+'</span><span>'+(x.tz||'')+' · '+new Date(x.lastSeen||Date.now()).toLocaleString()+'</span>'+(cur?'':'<button class="small-btn" data-end="'+doc.id+'">Завершить сессию</button>')+'</div>';box.appendChild(el)});box.querySelectorAll('[data-end]').forEach(b=>b.onclick=()=>d.collection('users').doc(u.uid).collection('sessions').doc(b.dataset.end).delete().then(loadSessions))}).catch(()=>box.textContent='Не удалось загрузить сессии')}
 function ensureSessions(){
   let p=addNavPanel('sessions','💻','Устройства'); if(!p||$('osxSessionsBlock')) return;
   p.innerHTML='<div class="osx-settings-card" id="osxSessionsBlock"><h4>💻 Устройства и сессии</h4><div style="color:var(--text-secondary);font-size:13px;margin-bottom:10px">Активные входы в аккаунт. IP/город требуют серверной части; пока отображаются данные браузера.</div><button class="small-btn" id="osxRefreshSessions">🔄 Обновить</button><div id="osxSessionsList" style="margin-top:10px">Загрузка…</div></div>';
   let r=$('osxRefreshSessions'); if(r) r.onclick=loadSessions; loadSessions();
 }
 function ensure(){ensurePrivacy();ensureSessions();document.body.classList.toggle('tg-ghost',get('ghost')==='1')}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ensure); else ensure();
 setInterval(()=>{ensure();touchSession()},1200);
})();
