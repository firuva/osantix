/* OSANTIX · Быстрые ответы (шаблоны)
   Фича-модуль (блок патча). */
(function(){
  var DEF=['Привет! 👋','Скоро буду 🙌','Спасибо!','Хорошо, договорились 👍','Я на связи','Можешь повторить?','Уже в пути 🚗','Перезвоню позже 📞','Принято ✅','Доброе утро! ☀️','Спокойной ночи 🌙'];
  function get(){ try{ var v=JSON.parse(localStorage.getItem('osantix_quick')||'null'); return Array.isArray(v)?v:DEF.slice(); }catch(e){ return DEF.slice(); } }
  function set(a){ try{ localStorage.setItem('osantix_quick', JSON.stringify(a)); }catch(e){} }
  function init(){
    var row=document.querySelector('.input-row'); var mi=document.getElementById('messageInput'); if(!row||!mi) return;
    if(document.getElementById('osxQuickBtn')) return;
    var btn=document.createElement('button'); btn.id='osxQuickBtn'; btn.type='button'; btn.className='icon-btn osx-quick-btn'; btn.title='Быстрые ответы'; btn.innerHTML='<i class="fas fa-bolt"></i>';
    var pop=document.createElement('div'); pop.id='osxQuickPop'; pop.className='osx-quick-pop';
    function render(){
      var a=get(); pop.innerHTML='';
      if(!a.length){ var em=document.createElement('div'); em.className='osx-quick-empty'; em.textContent='Шаблонов пока нет'; pop.appendChild(em); }
      a.forEach(function(t,i){ var r=document.createElement('div'); r.className='osx-quick-item'; var sp=document.createElement('span'); sp.className='osx-quick-txt'; sp.textContent=t; sp.onclick=function(){ var cur=mi.value; mi.value=(cur && cur.slice(-1)!==' '? cur+' ':cur)+t; mi.focus(); pop.classList.remove('show'); try{ mi.dispatchEvent(new Event('input')); }catch(e){} }; var del=document.createElement('button'); del.className='osx-quick-del'; del.type='button'; del.innerHTML='✕'; del.title='Удалить'; del.onclick=function(ev){ ev.stopPropagation(); var arr=get(); arr.splice(i,1); set(arr); render(); }; r.appendChild(sp); r.appendChild(del); pop.appendChild(r); });
      var add=document.createElement('button'); add.className='osx-quick-add'; add.type='button'; add.textContent='+ Добавить шаблон'; add.onclick=function(ev){ ev.stopPropagation(); var v=prompt('Текст быстрого ответа:'); if(v && v.trim()){ var arr=get(); arr.push(v.trim()); set(arr); render(); } }; pop.appendChild(add);
    }
    btn.onclick=function(e){ e.stopPropagation(); var show=!pop.classList.contains('show'); if(show) render(); pop.classList.toggle('show', show); };
    document.addEventListener('click', function(){ pop.classList.remove('show'); });
    pop.addEventListener('click', function(e){ e.stopPropagation(); });
    row.insertBefore(btn, mi); row.appendChild(pop);
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
