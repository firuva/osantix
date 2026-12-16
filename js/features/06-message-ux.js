/* OSANTIX · Двойной клик — копирование, линкификация, Esc-каскад
   Фича-модуль (блок патча). */
/* OSANTIX extra UX (beta-0.2) */
(function(){
    var mc = document.getElementById('messagesContainer');
    if(mc){
        mc.addEventListener('dblclick', function(e){
            var msg = e.target.closest && e.target.closest('.message');
            if(!msg) return;
            if(e.target.closest('button')||e.target.closest('a')||e.target.closest('img')||e.target.closest('audio')) return;
            var clone = msg.cloneNode(true);
            clone.querySelectorAll('.message-meta,.message-info,button').forEach(function(x){ x.remove(); });
            var txt = (clone.innerText||'').trim();
            if(!txt) return;
            try{ navigator.clipboard.writeText(txt); if(window.showToast) showToast('📋 Скопировано', true); }catch(_){ }
        });
        function linkifyEl(root){
            try{
                var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
                var nodes=[], n;
                while(n = walker.nextNode()){ if(n.parentNode && n.parentNode.closest && n.parentNode.closest('a')) continue; if(/https?:\/\/[^\s]+/.test(n.nodeValue)) nodes.push(n); }
                nodes.forEach(function(tn){
                    var s = tn.nodeValue, re=/https?:\/\/[^\s]+/g, frag=document.createDocumentFragment(), last=0, m;
                    while(m = re.exec(s)){ if(m.index>last) frag.appendChild(document.createTextNode(s.slice(last,m.index))); var a=document.createElement('a'); a.href=m[0]; a.target='_blank'; a.rel='noopener noreferrer'; a.textContent=m[0]; frag.appendChild(a); last=m.index+m[0].length; }
                    if(last<s.length) frag.appendChild(document.createTextNode(s.slice(last)));
                    if(tn.parentNode) tn.parentNode.replaceChild(frag, tn);
                });
            }catch(_){ }
        }
        var lobs = new MutationObserver(function(muts){ muts.forEach(function(mu){ mu.addedNodes && mu.addedNodes.forEach(function(nd){ if(nd.nodeType===1){ if(nd.classList && nd.classList.contains('message')) linkifyEl(nd); else nd.querySelectorAll && nd.querySelectorAll('.message').forEach(linkifyEl); } }); }); });
        lobs.observe(mc, { childList:true, subtree:true });
        mc.querySelectorAll('.message').forEach(linkifyEl);
    }
    document.addEventListener('keydown', function(e){
        if(e.key!=='Escape') return;
        var ep=document.getElementById('__composerEmoji'); if(ep){ ep.remove(); return; }
        var om=document.querySelector('.modal.active'); if(om && om.id!=='incomingCallModal'){ om.classList.remove('active'); return; }
        var csb=document.getElementById('chatSearchBar'); if(csb && csb.style.display!=='none'){ csb.style.display='none'; return; }
        var rb=document.getElementById('replyBanner'); if(rb && rb.classList.contains('show')){ var rc=document.getElementById('replyBannerClose'); if(rc) rc.click(); return; }
    });
})();
