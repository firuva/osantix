/* OSANTIX · Контекстное меню сообщений и фон чата
   Фича-модуль (блок патча). */
/* OSANTIX context menu + chat wallpaper (beta-0.2) */
(function(){
    var mc=document.getElementById('messagesContainer');
    if(mc){
        var menu=null;
        function closeMenu(){ if(menu){ menu.remove(); menu=null; } }
        function openMenu(x,y,msgEl){
            closeMenu();
            var own=msgEl.classList.contains('own');
            var mid=msgEl.dataset.mid;
            menu=document.createElement('div'); menu.className='osx-ctx-menu';
            var bar=document.createElement('div'); bar.className='osx-ctx-react';
            ['👍','❤️','😂','🔥','😮','😢','🙏'].forEach(function(emo){
                var rbn=document.createElement('button'); rbn.className='osx-ctx-emo'; rbn.type='button'; rbn.textContent=emo;
                rbn.addEventListener('click', function(ev){ ev.stopPropagation(); if(window.toggleReaction && mid){ try{ window.toggleReaction(mid, emo); }catch(_){ } } closeMenu(); });
                bar.appendChild(rbn);
            });
            menu.appendChild(bar);
            var list=document.createElement('div'); list.className='osx-ctx-list';
            var items=[['fa-reply','Ответить','.msg-reply-btn'],['fa-copy','Копировать','.msg-copy-btn'],['fa-thumbtack','Закрепить','.msg-pin-btn'],['fa-share','Переслать','.msg-fwd-btn'],['fa-star','В избранное','.msg-save-btn'],['fa-link','Копировать ссылку','LINK'],['fa-volume-up','Озвучить','TTS'],['fa-check-double','Выделить','SEL']];
            if(own){ items.push(['fa-pen','Изменить','EDIT']); items.push(['fa-trash','Удалить','DEL']); }
            items.forEach(function(it){
                var b=document.createElement('button'); b.type='button';
                b.innerHTML='<i class="fas '+it[0]+'"></i><span>'+it[1]+'</span>';
                if(it[2]==='DEL') b.className='danger';
                b.addEventListener('click', function(ev){ ev.stopPropagation();
                    if(it[2]==='EDIT'){ var eb=msgEl.querySelector('.msg-del[title="Изменить"]'); if(eb) eb.click(); }
                    else if(it[2]==='DEL'){ var d2=msgEl.querySelector('.msg-del[title="Удалить"]'); if(d2) d2.click(); }
                    else if(it[2]==='LINK'){ try{ var lu=location.href.split('#')[0]+'#msg-'+mid; if(navigator.clipboard&&navigator.clipboard.writeText){ navigator.clipboard.writeText(lu); } if(window.showToast) showToast('Ссылка скопирована', true); }catch(_){ } }
                    else if(it[2]==='TTS'){ try{ var tx=(msgEl.dataset&&msgEl.dataset.text)||''; if(!tx){ var sp=msgEl.querySelector('span'); tx=sp?(sp.innerText||sp.textContent):''; } tx=(tx||'').trim(); if(tx&&window.speechSynthesis){ var doSpeak=function(){ try{ speechSynthesis.cancel(); var ut=new SpeechSynthesisUtterance(tx); ut.lang='ru-RU'; ut.rate=1; var vs=speechSynthesis.getVoices()||[]; var rv=vs.filter(function(v){return /ru/i.test(v.lang||'');})[0]; if(rv)ut.voice=rv; speechSynthesis.speak(ut); }catch(e){} }; if((speechSynthesis.getVoices()||[]).length){ doSpeak(); } else { try{ speechSynthesis.onvoiceschanged=function(){ doSpeak(); speechSynthesis.onvoiceschanged=null; }; }catch(e){} setTimeout(doSpeak,300); } if(window.showToast) showToast('🔊 Озвучиваю', true); } else if(window.showToast){ showToast('Нет текста для озвучки'); } }catch(_){ } }
                    else if(it[2]==='SEL'){ ev.stopPropagation(); if(window.osxEnterSelect) window.osxEnterSelect(mid); }
                    else { var tb=msgEl.querySelector(it[2]); if(tb) tb.click(); }
                    closeMenu();
                });
                list.appendChild(b);
            });
            menu.appendChild(list);
            document.body.appendChild(menu);
            var mw=menu.offsetWidth, mh=menu.offsetHeight;
            menu.style.left=Math.max(8, Math.min(x, window.innerWidth-mw-8))+'px';
            menu.style.top=Math.max(8, Math.min(y, window.innerHeight-mh-8))+'px';
        }
        mc.addEventListener('contextmenu', function(e){ var m=e.target.closest && e.target.closest('.message'); if(!m) return; e.preventDefault(); openMenu(e.clientX, e.clientY, m); });
        var lpTimer=null, lpMsg=null, lpXY=null;
        mc.addEventListener('touchstart', function(e){ var m=e.target.closest && e.target.closest('.message'); if(!m) return; lpMsg=m; var t=e.touches[0]; lpXY={x:t.clientX,y:t.clientY}; lpTimer=setTimeout(function(){ if(lpMsg&&lpXY) openMenu(lpXY.x, lpXY.y, lpMsg); }, 500); }, {passive:true});
        function lpCancel(){ if(lpTimer){ clearTimeout(lpTimer); lpTimer=null; } }
        mc.addEventListener('touchend', lpCancel); mc.addEventListener('touchmove', lpCancel); mc.addEventListener('touchcancel', lpCancel);
        document.addEventListener('click', closeMenu);
        document.addEventListener('scroll', closeMenu, true);
    }
    // chat wallpaper
    var KEY='osantix_wall';
    var WALLS=[{n:'Нет',v:''},{n:'Сумерки',v:'linear-gradient(135deg,#1e293b,#0f172a)'},{n:'Океан',v:'linear-gradient(135deg,#0f2027,#203a43,#2c5364)'},{n:'Закат',v:'linear-gradient(135deg,#3a1c1c,#2d1b2e)'},{n:'Лес',v:'linear-gradient(135deg,#1a2a1a,#0f1f14)'},{n:'Графит',v:'#15171c'},{n:'Слива',v:'linear-gradient(135deg,#231733,#13111f)'},{n:'Роза',v:'linear-gradient(135deg,#2a1622,#1a1020)'}];
    function applyWall(v){ var m=document.getElementById('messagesContainer'); if(!m) return; m.style.background=v||''; if(v) m.style.backgroundSize='cover'; }
    try{ applyWall(localStorage.getItem(KEY)||''); }catch(_){ }
    var wb=document.getElementById('osxWallBtn');
    if(wb){
        var pop=null;
        function closeP(){ if(pop){ pop.remove(); pop=null; } }
        wb.addEventListener('click', function(e){ e.stopPropagation(); if(pop){ closeP(); return; }
            pop=document.createElement('div'); pop.className='osx-wall-pop';
            WALLS.forEach(function(w){ var sw=document.createElement('button'); sw.className='osx-wall-sw'; sw.title=w.n; sw.style.background=w.v||'repeating-linear-gradient(45deg,#555 0 6px,#333 6px 12px)'; sw.addEventListener('click', function(ev){ ev.stopPropagation(); applyWall(w.v); try{ localStorage.setItem(KEY,w.v); }catch(_){ } if(window.showToast) showToast('🖼️ Фон: '+w.n, true); closeP(); }); pop.appendChild(sw); });
            document.body.appendChild(pop);
            var r=wb.getBoundingClientRect(); pop.style.top=(r.bottom+6)+'px'; pop.style.left=Math.max(8, Math.min(r.left, window.innerWidth-pop.offsetWidth-8))+'px';
        });
        document.addEventListener('click', closeP);
    }
})();
