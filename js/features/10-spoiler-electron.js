/* OSANTIX · Раскрытие спойлеров, класс osx-electron
   Фича-модуль (блок патча). */
/* OSANTIX spoiler reveal + desktop detect (beta-0.2) */
(function(){
  document.addEventListener('click', function(e){
    var sp = e.target.closest && e.target.closest('.osx-spoiler');
    if(sp && !sp.classList.contains('revealed')){ e.stopPropagation(); sp.classList.add('revealed'); }
  }, true);
  try{ if(window.osantixDesktop && window.osantixDesktop.isElectron){ document.documentElement.classList.add('osx-electron'); } }catch(_){ }
})();
