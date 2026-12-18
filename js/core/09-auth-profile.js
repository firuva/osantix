/* OSANTIX · Auth-состояние, вход/регистрация, редактирование профиля, выход, loading
   Модуль выделен из основного скрипта без изменения логики. */
auth.onAuthStateChanged(async user => {
    if (user) {
        currentUser = user;
        
        authScreen.classList.remove('active');
        messengerUI.classList.add('active');
        authError.textContent = '';
        
        if (Notification.permission === 'granted') {
            notificationEnabled = true;
            updateNotifBtn();
        }
        
        const userRef = db.collection('users').doc(user.uid);
        // Не держим загрузочный экран, если база тормозит или недоступна:
        // по таймауту показываем интерфейс, данные догрузятся позже.
        const withTimeout = (p, ms) => Promise.race([p, new Promise(r => setTimeout(() => r(null), ms))]);
        const docSnap = await withTimeout(userRef.get(), 8000);
        if (!docSnap) {
            // База не ответила вовремя: интерфейс показываем, профиль догрузится в loadProfileUI.
            hideLoadingScreen();
        } else if (!docSnap.exists) {
            let uname = user.email.split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '');
            if (uname.length < 2) uname = 'user' + Math.random().toString(36).substr(2, 4);
            // Создание профиля может не пройти (квота/сеть) — не срываем загрузку приложения.
            try {
                await userRef.set({
                    uid: user.uid,
                    email: user.email,
                    username: uname,
                    displayName: user.email.split('@')[0],
                    bio: '',
                    customPrefix: '',
                    photoURL: 'https://placehold.co/80x80/5865f2/white?text=U',
                    bannerURL: 'https://placehold.co/400x100/2b2d31/2b2d31',
                    online: true,
                    lastSeen: new Date(),
                    device: osxDetectDevice(),
                    showDevice: osxShowDevice()
                });
            } catch (e) { console.warn('Не удалось создать профиль:', e); }
        }
        // Присутствие теперь публикуется в Realtime Database (модуль 18), поэтому
        // запись в Firestore при входе больше не нужна. Раньше эта запись при
        // исчерпанной квоте выбрасывала исключение и обрывала загрузку профиля —
        // из-за этого в сайдбаре оставались заглушки «OSANTIX / @username».

        // Квота Firestore: одна проверочная запись. Если лимит исчерпан —
        // модуль 21 уводит на экран техперерыва и мы здесь останавливаемся.
        // Если квота в порядке — молча продолжаем.
        if (window.__osxQuota) {
            var quotaOk = await window.__osxQuota.probe(user.uid);
            if (!quotaOk) return;
        }

        // ВАЖНО: профиль показываем ДО инициализации шифрования. initE2EE делает
        // записи в Firestore (публикация ключей); при исчерпанной квоте они ретраятся
        // десятками секунд и задерживали появление имени/аватарки в сайдбаре.
        try { await loadProfileUI(user.uid); } catch (e) { console.warn('Профиль:', e); hideLoadingScreen(); }
        try { await initE2EE(user.uid); } catch (e) { console.warn('E2EE init:', e); }
        loadChats();
        loadFriends();
        loadFriendRequests();

        listenFriendRequests();
        
        // Присутствие переехало в Realtime Database: там нет квоты на записи,
        // а onDisconnect гасит статус мгновенно. Firestore для этого больше
        // не дёргаем — это была главная причина исчерпания лимита.
        if (window.__osxPresence) {
            if (presenceInterval) { clearInterval(presenceInterval); presenceInterval = null; }
            window.__osxPresence.start(user.uid);
        } else {
            // Запасной путь: если RTDB не загрузилась, работает прежний механизм.
            if (presenceInterval) clearInterval(presenceInterval);
            presenceInterval = setInterval(() => {
                if (currentUser) db.collection('users').doc(currentUser.uid).update(osxPresenceFields()).catch(() => {});
            }, 120000);
        }
        
        if (window.AppLock) window.AppLock.resetIdle();
        
        if (!beforeUnloadBound) {
            beforeUnloadBound = true;
            window.addEventListener('beforeunload', () => {
                // Статус гасит onDisconnect в RTDB; Firestore больше не трогаем.
            });
        }
        
    } else {

        hideLoadingScreen();
        if (window.__osxPresence) window.__osxPresence.stop();
        authScreen.classList.add('active');
        messengerUI.classList.remove('active');
        authLoading.classList.remove('active');
        
        if (messagesUnsubscribe) messagesUnsubscribe();
        if (chatsUnsubscribe) chatsUnsubscribe();
        if (friendRequestsListener) friendRequestsListener();
        if (window.__peerPresenceUnsubs) { Object.keys(window.__peerPresenceUnsubs).forEach(function (k) { try { window.__peerPresenceUnsubs[k](); } catch (e) {} delete window.__peerPresenceUnsubs[k]; }); }
        if (chatDocUnsub) { chatDocUnsub(); chatDocUnsub = null; }
        if (peerDocUnsub) { peerDocUnsub(); peerDocUnsub = null; }
        if (presenceInterval) { clearInterval(presenceInterval); presenceInterval = null; }
        myKeyPair = null; myPublicJwk = null;
        if (typeof resetE2EEWait === 'function') resetE2EEWait();
        Object.keys(sharedKeyCache).forEach(k => delete sharedKeyCache[k]);
        Object.keys(peerKeyCache).forEach(k => delete peerKeyCache[k]);
        currentUser = null;
        currentChatWith = null;
    }
});

function osxAuthErr(e){ var c=(e&&e.code)||''; if(c==='auth/network-request-failed') return '⚠️ Нет связи. Проверьте интернет и попробуйте снова.'; if(c==='auth/wrong-password'||c==='auth/invalid-credential') return '❌ Неверный email или пароль.'; if(c==='auth/user-not-found') return '❌ Пользователь не найден.'; if(c==='auth/invalid-email') return '❌ Некорректный email.'; if(c==='auth/email-already-in-use') return '❌ Этот email уже зарегистрирован.'; if(c==='auth/weak-password') return '❌ Пароль слишком простой (мин. 6 символов).'; if(c==='auth/too-many-requests') return '⏳ Слишком много попыток. Подождите немного.'; if(c==='auth/user-disabled') return '🚫 Аккаунт отключён.'; return (e&&e.message)?e.message:'Ошибка входа.'; }
document.getElementById('loginBtn').onclick = async () => {
    const email = document.getElementById('authEmail')?.value.trim() || '';
    const pwd = document.getElementById('authPassword')?.value || '';
    
    if (!email || !pwd) {
        authError.textContent = 'Заполните email и пароль';
        return;
    }
    
    authError.textContent = '';
    authLoading.classList.add('active');
    
    try {
        await auth.signInWithEmailAndPassword(email, pwd);
    } catch (e) {
        authError.textContent = osxAuthErr(e);
        authLoading.classList.remove('active');
    }
};

document.getElementById('registerBtn').onclick = async () => {
    const email = document.getElementById('authEmail')?.value.trim() || '';
    const pwd = document.getElementById('authPassword')?.value || '';
    
    if (!email || !pwd) {
        authError.textContent = 'Заполните email и пароль';
        return;
    }
    
    if (pwd.length < 6) {
        authError.textContent = 'Пароль должен быть не менее 6 символов';
        return;
    }
    
    authError.textContent = '';
    authLoading.classList.add('active');
    
    try {
        let cred = await auth.createUserWithEmailAndPassword(email, pwd);
        let uname = cred.user.email.split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '');
        if (uname.length < 2) uname = 'user' + Math.random().toString(36).substr(2, 4);
        await db.collection('users').doc(cred.user.uid).set({
            uid: cred.user.uid,
            email: cred.user.email,
            username: uname,
            displayName: cred.user.email.split('@')[0],
            bio: '',
            customPrefix: '',
            photoURL: 'https://placehold.co/80x80/5865f2/white?text=U',
            bannerURL: 'https://placehold.co/400x100/2b2d31/2b2d31',
            online: true,
            lastSeen: new Date()
        });
        showToast("✅ Аккаунт создан!", true);
    } catch (e) {
        authError.textContent = osxAuthErr(e);
        authLoading.classList.remove('active');
    }
};

document.getElementById('authPassword').addEventListener('keyup', (e) => {
    if (e.key === 'Enter') document.getElementById('loginBtn').click();
});

document.getElementById('editProfileBtn').onclick = () => document.getElementById('editProfileModal').classList.add('active');
document.getElementById('closeModalBtn').onclick = () => document.getElementById('editProfileModal').classList.remove('active');
document.getElementById('closeViewModalBtn').onclick = () => document.getElementById('viewProfileModal').classList.remove('active');

document.getElementById('myProfileBtn').onclick = (e) => { if (e.target.closest('.profile-actions') || e.target.closest('.avatar-wrapper') || e.target.closest('.banner-area') || e.target.closest('button') || e.target.closest('a') || e.target.closest('input')) return; if (currentUser) showUserProfile(currentUser.uid); };
document.getElementById('avatarWrapper').onclick = () => document.getElementById('uploadAvatarBtn').click();
document.getElementById('bannerArea').onclick = () => document.getElementById('uploadBannerBtn').click();

document.getElementById('saveProfileModalBtn').onclick = async () => {
    let nu = document.getElementById('modalUsername')?.value.toLowerCase().replace(/[^a-z0-9]/g, '') || '';
    if (nu.length < 2) nu = currentUser?.email.split('@')[0].substring(0, 8) || 'user';
    await db.collection('users').doc(currentUser.uid).update({
        displayName: document.getElementById('modalDisplayName')?.value || '',
        username: nu,
        bio: document.getElementById('modalBio')?.value || '',
        customPrefix: document.getElementById('modalCustomPrefix')?.value || ''
    });
    document.getElementById('editProfileModal').classList.remove('active');
    loadProfileUI(currentUser.uid);
    showToast("✅ Профиль обновлён", true);
};

document.getElementById('uploadAvatarBtn').onclick = () => {
    let i = document.createElement('input');
    i.type = 'file';
    i.accept = 'image/*';
    i.onchange = async e => {
        let f = e.target.files[0];
        if (f) {
            try {
                let base64 = await fileToBase64(f);
                base64 = await compressImage(base64, 200, 0.7);
                await db.collection('users').doc(currentUser.uid).update({ photoURL: base64 });
                loadProfileUI(currentUser.uid);
                showToast("✅ Аватар обновлён", true);
            } catch (err) {
                showToast("❌ " + err.message);
            }
        }
    };
    i.click();
};

document.getElementById('uploadBannerBtn').onclick = () => {
    let i = document.createElement('input');
    i.type = 'file';
    i.accept = 'image/*';
    i.onchange = async e => {
        let f = e.target.files[0];
        if (f) {
            try {
                let base64 = await fileToBase64(f);
                base64 = await compressImage(base64, 400, 0.7);
                await db.collection('users').doc(currentUser.uid).update({ bannerURL: base64 });
                loadProfileUI(currentUser.uid);
                showToast("✅ Баннер обновлён", true);
            } catch (err) {
                showToast("❌ " + err.message);
            }
        }
    };
    i.click();
};

document.getElementById('logoutBtn').onclick = async () => {
    // Сначала отписываем всё: иначе листенеры ловят permission-denied после отзыва токена.
    if (messagesUnsubscribe) messagesUnsubscribe();
    if (chatsUnsubscribe) chatsUnsubscribe();
    if (friendRequestsListener) friendRequestsListener();
    if (chatDocUnsub) { chatDocUnsub(); chatDocUnsub = null; }
    if (peerDocUnsub) { peerDocUnsub(); peerDocUnsub = null; }
    if (typeof groupsListUnsub !== 'undefined' && groupsListUnsub) { groupsListUnsub(); groupsListUnsub = null; }
    if (currentUser) {
        // Статус «офлайн» не критичен: не даём квоте или сети заблокировать выход.
        try { await db.collection('users').doc(currentUser.uid).update({ online: false, lastSeen: new Date() }); } catch (e) { /* no-op */ }
    }
    try { await auth.signOut(); } catch (e) { console.warn('signOut', e); }
};

window.sendFriendRequest = sendFriendRequest;
window.acceptFriendRequest = acceptFriendRequest;
window.rejectFriendRequest = rejectFriendRequest;
window.removeFriend = removeFriend;
window.confirmRemoveFriend = function(uid){ if (confirm('Удалить этого пользователя из друзей?')) { removeFriend(uid); var m=document.getElementById('viewProfileModal'); if(m) m.classList.remove('active'); } };
window.showUserProfile = showUserProfile;
window.openChat = openChat;
window.closeChat = closeChat;
window.requestNotificationPermission = requestNotificationPermission;

setTimeout(() => { updateProgress(30, 'Подключение к Firebase...'); }, 300);
setTimeout(() => { updateProgress(60, 'Проверка авторизации...'); }, 800);
setTimeout(() => { updateProgress(80, 'Загрузка профиля...'); }, 1300);

setTimeout(() => { try { hideLoadingScreen(); } catch (_) {} }, 30000);
(function(){ try { var lu = localStorage.getItem('osantix_last_username'); var lg = document.getElementById('loadingGreet'); if (lg) lg.textContent = lu ? ('👋 С возвращением, @' + lu + '!') : '👋 Добро пожаловать в OSANTIX'; } catch(e){} })();

(function(){
    var tips = [
        '🔒 Переписку читаете только вы и собеседник.',
        '💬 Наведите на сообщение — можно ответить или поставить реакцию.',
        '👥 Создавайте групповые чаты из списка друзей.',
        '📞 Звоните друзьям прямо в приложении — аудио и видео.',
        '📲 Установите OSANTIX как приложение на телефон.',
        '🎨 Тему оформления можно сменить в Настройках.',
        '🔑 Сверяйте «безопасные коды», чтобы убедиться в собеседнике.',
        '🏆 Заглядывайте в Центр — задания, уровни и Магазин ждут вас.',
        '⚡ Ctrl+K — мгновенный переход между чатами.',
        '🙈 Награды можно скрыть из профиля в разделе «Аккаунт».',
        '✨ Сменить акцентный цвет интерфейса можно в Настройках.'
    ];
    var el = document.getElementById('loadingTip');
    if (!el) return;
    var i = Math.floor(Math.random() * tips.length);
    el.textContent = tips[i];
    var timer = setInterval(function(){
        var ls = document.getElementById('loadingScreen');
        if (!ls || ls.classList.contains('fade-out') || ls.style.display === 'none') { clearInterval(timer); return; }
        el.style.opacity = '0';
        setTimeout(function(){ i = (i + 1) % tips.length; el.textContent = tips[i]; el.style.opacity = '0.75'; }, 400);
    }, 2600);
})();

(function(){
    if (!document.body) return;
    var bar = document.createElement('div');
    bar.id = 'netStatusBar';
    bar.style.cssText = 'position:fixed;left:50%;top:14px;transform:translateX(-50%) translateY(-160%);z-index:12000;padding:8px 18px;border-radius:999px;font-size:13px;font-weight:600;color:#fff;box-shadow:0 6px 24px rgba(0,0,0,0.4);transition:transform .35s cubic-bezier(.4,0,.2,1);pointer-events:none;white-space:nowrap;';
    document.body.appendChild(bar);
    var hideTimer;
    function show(online){
        bar.textContent = online ? '🟢 Соединение восстановлено' : '🔴 Нет подключения к интернету';
        bar.style.background = online ? '#3ba55d' : '#ed4245';
        bar.style.transform = 'translateX(-50%) translateY(0)';
        clearTimeout(hideTimer);
        if (online) hideTimer = setTimeout(function(){ bar.style.transform = 'translateX(-50%) translateY(-160%)'; }, 2600);
    }
    window.addEventListener('online', function(){ show(true); });
    window.addEventListener('offline', function(){ show(false); });
    if (navigator.onLine === false) show(false);
})();
