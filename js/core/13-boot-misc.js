/* OSANTIX · PWA, FCM, слушатель звонков, хоткеи, эмодзи-композер, счётчик непрочитанных
   Модуль выделен из основного скрипта без изменения логики. */
(function () {

    const appUrl = location.href.split('#')[0].split('?')[0];
    const manifest = {
        name: 'OSANTIX', short_name: 'OSANTIX', id: appUrl, start_url: appUrl, scope: appUrl, display: 'standalone',
        background_color: '#0e0e10', theme_color: '#17212b',
        icons: [{ src: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' rx='20' fill='%235865f2'/><text x='50' y='72' font-size='64' text-anchor='middle' fill='white'>✦</text></svg>", sizes: '192x192 512x512', type: 'image/svg+xml' }]
    };
    try {
        const blob = new Blob([JSON.stringify(manifest)], { type: 'application/manifest+json' });
        const link = document.createElement('link');
        link.rel = 'manifest'; link.href = URL.createObjectURL(blob);
        document.head.appendChild(link);
    } catch (e) {}
    if ('serviceWorker' in navigator) {
        window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
    }
    let deferredPrompt = null;
    const installBtn = document.getElementById('installBtn');
    window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredPrompt = e; if (installBtn) installBtn.style.display = 'block'; });
    if (installBtn) installBtn.addEventListener('click', async () => { if (!deferredPrompt) return; deferredPrompt.prompt(); try { await deferredPrompt.userChoice; } catch (e) {} deferredPrompt = null; installBtn.style.display = 'none'; });
    window.addEventListener('appinstalled', () => { if (installBtn) installBtn.style.display = 'none'; });
})();
const FCM_VAPID_KEY = ''; 
async function initFcm() {
    if (!FCM_VAPID_KEY) return;
    if (!('serviceWorker' in navigator)) return;
    try {
        if (!firebase.messaging || (firebase.messaging.isSupported && !(await firebase.messaging.isSupported()))) return;
        const reg = await navigator.serviceWorker.register('firebase-messaging-sw.js');
        const messaging = firebase.messaging();
        const token = await messaging.getToken({ vapidKey: FCM_VAPID_KEY, serviceWorkerRegistration: reg });
        if (token && currentUser) await db.collection('users').doc(currentUser.uid).set({ fcmTokens: firebase.firestore.FieldValue.arrayUnion(token) }, { merge: true });
        messaging.onMessage(payload => {
            const n = payload.notification || {};
            showToast('🔔 ' + (n.title || 'Новое уведомление'), true);
            if (typeof notificationEnabled !== 'undefined' && notificationEnabled && Notification.permission === 'granted') new Notification(n.title || 'OSANTIX', { body: n.body || '' });
        });
    } catch (e) { console.warn('FCM init failed', e); }
}

auth.onAuthStateChanged(u => {
    if (u) {
        setTimeout(() => {
            try { loadGroups(); } catch (e) {}
            try { initCallListener(); } catch (e) {}
            try { initFcm(); } catch (e) {}
        }, 1800);
    } else {
        if (groupsListUnsub) { groupsListUnsub(); groupsListUnsub = null; }
        if (callListenerUnsub) { callListenerUnsub(); callListenerUnsub = null; }
    }
});

document.addEventListener('keydown', function(e){
    if (e.key !== 'Escape') return;
    if (window.__replyingTo && window.clearReply) { window.clearReply(); return; }
    var open = document.querySelectorAll('.modal.active');
    if (!open.length) return;
    open.forEach(function(m){
        if (m.id === 'incomingCallModal') return; 
        m.classList.remove('active');
    });
});

(function(){ /* OSANTIX: дубликат кнопки "вниз" удалён — используется #osxScrollBtn */ })();

(function(){
    var EMOJIS = ['😀','😂','😍','🥰','😎','🤔','😢','😡','👍','👎','🙏','🔥','❤️','🎉','✨','💯','😅','😭','🤣','😘','😉','🙃','😴','🤗','👏','💪','🙌','🤝','👀','💀','🥳','😏','😬','🤯','🥺','😇','😌','😋','🍀','🌟'];
    var btn = document.getElementById('emojiBtn');
    var inp = document.getElementById('messageInput');
    function closePop(){ var p = document.getElementById('__composerEmoji'); if (p) p.remove(); }
    if (btn && inp) {
        btn.addEventListener('click', function(e){
            e.stopPropagation();
            if (document.getElementById('__composerEmoji')) { closePop(); return; }
            var pop = document.createElement('div');
            pop.id = '__composerEmoji';
            pop.className = 'emoji-pop';
            pop.style.cssText = 'flex-wrap:wrap;max-width:300px;max-height:210px;overflow-y:auto;';
            EMOJIS.forEach(function(em){
                var s = document.createElement('span');
                s.textContent = em;
                s.addEventListener('click', function(){
                    var start = (typeof inp.selectionStart === 'number') ? inp.selectionStart : inp.value.length;
                    var end = (typeof inp.selectionEnd === 'number') ? inp.selectionEnd : inp.value.length;
                    inp.value = inp.value.slice(0, start) + em + inp.value.slice(end);
                    inp.focus();
                    var pos = start + em.length;
                    try { inp.setSelectionRange(pos, pos); } catch(_){}
                });
                pop.appendChild(s);
            });
            document.body.appendChild(pop);
            var r = btn.getBoundingClientRect();
            pop.style.left = Math.max(8, Math.min(r.left, window.innerWidth - pop.offsetWidth - 8)) + 'px';
            pop.style.top = Math.max(8, r.top - pop.offsetHeight - 8) + 'px';
        });
        document.addEventListener('click', function(e){
            var p = document.getElementById('__composerEmoji');
            if (p && !p.contains(e.target) && e.target !== btn) closePop();
        });
    }
    var mc = document.getElementById('messagesContainer');
    if (mc && !mc.dataset.dblReactBound) {
        mc.dataset.dblReactBound = '1';
        mc.addEventListener('dblclick', function(e){
            var msgEl = e.target.closest && e.target.closest('.message[data-mid]');
            if (msgEl && window.toggleReaction) {
                if (window.getSelection) { var sel = window.getSelection(); if (sel && sel.removeAllRanges) sel.removeAllRanges(); }
                window.toggleReaction(msgEl.dataset.mid, '❤️');
            }
        });
    }
})();

window.__flashUnread = (function(){
    var orig = null, timer = null;
    document.addEventListener('visibilitychange', function(){
        if (!document.hidden && timer) { clearInterval(timer); timer = null; if (orig !== null) document.title = orig; }
    });
    return function(){
        if (!document.hidden || timer) return;
        orig = document.title;
        var on = false;
        timer = setInterval(function(){ document.title = on ? orig : '💬 Новое сообщение'; on = !on; }, 1000);
        try {
            var AC = window.AudioContext || window.webkitAudioContext;
            if (AC) {
                var ctx = new AC();
                var o = ctx.createOscillator(), g = ctx.createGain();
                o.type = 'sine'; o.frequency.value = 660;
                g.gain.setValueAtTime(0.0001, ctx.currentTime);
                g.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + 0.02);
                g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.32);
                o.connect(g); g.connect(ctx.destination);
                o.start(); o.stop(ctx.currentTime + 0.34);
                o.onended = function(){ try { ctx.close(); } catch(_){} };
            }
        } catch(_){}
    };
})();

console.log('%c✅ OSANTIX telegram-1.0 build 4 (исправлен вечный онлайн) — свежий файл', 'color:#3390ec;font-weight:bold.');
console.log('✅ Osantix Social loaded! Версия ' + APP_VERSION + ' · Сквозное шифрование (E2EE) активно: ' + (OsantixCrypto.supported ? 'да' : 'нет'));

if (!OsantixCrypto.supported && !window.isSecureContext) {
    console.warn('⚠️ E2EE отключён: страница открыта в небезопасном контексте (http). '
        + 'Откройте приложение по https:// (запустите server_https.py) или через http://localhost — и шифрование включится автоматически.');
}
