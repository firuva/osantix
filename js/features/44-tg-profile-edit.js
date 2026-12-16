/* OSANTIX · Telegram-стиль редактирования профиля
   Фича-модуль (блок патча). */
(function(){
  function $(id){ return document.getElementById(id); }
  function build(){
    var modal=$('editProfileModal'); if(!modal) return;
    var mc=modal.querySelector('.modal-content'); if(!mc) return;
    if(!mc.querySelector('.osx-tgpe-hero')){
      var h2=mc.querySelector('h2');
      var hero=document.createElement('div'); hero.className='osx-tgpe-hero';
      hero.innerHTML='<div class="osx-tgpe-banner" id="osxTgpeBanner"><button type="button" class="osx-tgpe-bannerbtn" id="osxTgpeBannerBtn"><i class="fas fa-image"></i> \u041e\u0431\u043b\u043e\u0436\u043a\u0430</button></div><div class="osx-tgpe-avwrap"><img class="osx-tgpe-av" id="osxTgpeAv" alt=""><button type="button" class="osx-tgpe-cam" id="osxTgpeCam" title="\u0421\u043c\u0435\u043d\u0438\u0442\u044c \u0444\u043e\u0442\u043e"><i class="fas fa-camera"></i></button></div>';
      if(h2 && h2.nextSibling){ mc.insertBefore(hero, h2.nextSibling); } else { mc.insertBefore(hero, mc.firstChild); }
      // wire avatar/banner к существующим кнопкам
      var cam=$('osxTgpeCam'); if(cam) cam.addEventListener('click', function(){ var b=$('uploadAvatarBtn'); if(b) b.click(); });
      var bb=$('osxTgpeBannerBtn'); if(bb) bb.addEventListener('click', function(){ var b=$('uploadBannerBtn'); if(b) b.click(); });
    }
    // @ перед юзернеймом
    var uinp=$('modalUsername');
    if(uinp && !uinp.parentElement.classList.contains('osx-tgpe-uwrap')){
      uinp.parentElement.classList.add('osx-tgpe-uwrap');
      var at=document.createElement('span'); at.className='osx-tgpe-at'; at.textContent='@';
      uinp.parentElement.appendChild(at);
    }
    // счётчик bio
    var bio=$('modalBio');
    if(bio && !bio._osxCounted){
      bio._osxCounted=true; bio.setAttribute('maxlength','70');
      var cnt=document.createElement('span'); cnt.className='osx-tgpe-count'; cnt.id='osxTgpeBioCount';
      if(bio.parentElement){ bio.parentElement.appendChild(cnt); }
      var upd=function(){ var n=(bio.value||'').length; cnt.textContent=n+' / 70'; };
      bio.addEventListener('input', upd); upd();
    }
  }
  function refreshPreview(){
    var av=$('osxTgpeAv'), src=$('avatarImg');
    if(av && src && src.src){ av.src=src.src; }
    var ban=$('osxTgpeBanner');
    try{ var bsrc=$('profileBanner')||$('bannerImg'); if(ban && bsrc){ var u=bsrc.src||(getComputedStyle(bsrc).backgroundImage||'').replace(/^url\([\"']?|[\"']?\)$/g,''); if(u && u!=='none'){ ban.style.backgroundImage='url('+u+')'; ban.style.backgroundSize='cover'; ban.style.backgroundPosition='center'; } } }catch(e){}
    var bio=$('modalBio'), cnt=$('osxTgpeBioCount'); if(bio&&cnt){ cnt.textContent=((bio.value||'').length)+' / 70'; }
  }
  // наблюдаем за открытием модалки
  var modal=$('editProfileModal');
  if(modal){
    build();
    if(window.MutationObserver){
      new MutationObserver(function(){ if(modal.classList.contains('active')){ build(); setTimeout(refreshPreview,30); } }).observe(modal,{attributes:true,attributeFilter:['class']});
    }
  } else {
    document.addEventListener('DOMContentLoaded', build);
  }
})();
