/* OSANTIX · Плавающая палитра акцентного цвета
   Фича-модуль (блок патча). */
(function(){
  var SW=[['#5865f2','#4752c4','Индиго'],['#23a55a','#1d8a4b','Зелёный'],['#eb459e','#c93184','Розовый'],['#faa81a','#d98e0f','Оранжевый'],['#ed4245','#c93537','Красный'],['#3aa8c9','#2d87a3','Голубой'],['#9b59b6','#804399','Фиолетовый'],['#11806a','#0c5e4e','Изумруд'],['#00b8d4','#0095aa','Бирюзовый'],['#607d8b','#4b5a63','Графит']];
  function apply(a,h){ var r=document.documentElement; r.style.setProperty('--accent',a); r.style.setProperty('--accent-hover',h||a); }
  function saved(){ try{ return JSON.parse(localStorage.getItem('osantix_accent')||'null'); }catch(e){ return null; } }
  var sv=saved(); if(sv&&sv.a) apply(sv.a,sv.h);
  function init(){
    if(document.getElementById('osxThemeBtn')) return;
    var btn=document.createElement('button'); btn.id='osxThemeBtn'; btn.className='osx-theme-btn'; btn.type='button'; btn.title='Цвет оформления'; btn.innerHTML='<i class="fas fa-palette"></i>';
    var pop=document.createElement('div'); pop.id='osxThemePop'; pop.className='osx-theme-pop';
    SW.forEach(function(c){ var d=document.createElement('button'); d.className='osx-theme-sw'; d.type='button'; d.title=c[2]; d.style.background=c[0]; d.onclick=function(ev){ ev.stopPropagation(); apply(c[0],c[1]); try{ localStorage.setItem('osantix_accent', JSON.stringify({a:c[0],h:c[1]})); }catch(e){} pop.classList.remove('show'); if(window.showToast) showToast('Тема: '+c[2], true); }; pop.appendChild(d); });
    var rs=document.createElement('button'); rs.className='osx-theme-reset'; rs.type='button'; rs.textContent='Сбросить'; rs.onclick=function(ev){ ev.stopPropagation(); apply('#5865f2','#4752c4'); try{ localStorage.removeItem('osantix_accent'); }catch(e){} pop.classList.remove('show'); if(window.showToast) showToast('Тема сброшена', true); }; pop.appendChild(rs);
    btn.onclick=function(e){ e.stopPropagation(); pop.classList.toggle('show'); };
    document.addEventListener('click', function(){ pop.classList.remove('show'); });
    document.body.appendChild(btn); document.body.appendChild(pop);
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
