/* OSANTIX · Уведомления, AppLock (PIN), работа с файлами, favicon
   Модуль выделен из основного скрипта без изменения логики. */
let notificationEnabled = false;
let friendRequestsListener = null;

function requestNotificationPermission() {
    if (!('Notification' in window)) {
        showToast("❌ Ваш браузер не поддерживает уведомления");
        return;
    }
    if (Notification.permission === 'granted') {
        notificationEnabled = true;
        updateNotifBtn();
        showToast("✅ Уведомления уже включены", true);
        return;
    }
    if (Notification.permission === 'denied') {
        showToast("❌ Уведомления заблокированы. Разрешите в настройках браузера");
        return;
    }
    Notification.requestPermission().then(permission => {
        if (permission === 'granted') {
            notificationEnabled = true;
            updateNotifBtn();
            showToast("✅ Уведомления включены!", true);
            sendBrowserNotification('🔔 Osantix', 'Уведомления работают!');
        } else {
            showToast("❌ Вы отклонили уведомления");
        }
    });
}

function sendBrowserNotification(title, body, icon = null) {
    if (!notificationEnabled || Notification.permission !== 'granted') return;
    try {
        const options = {
            body: body,
            icon: icon || document.getElementById('avatarImg')?.src || 'https://placehold.co/80x80/5865f2/white?text=O',
            tag: 'osantix-notification',
            requireInteraction: true,
            data: { url: window.location.href }
        };
        const notif = new Notification(title, options);
        notif.onclick = function() { window.focus(); this.close(); };
        setTimeout(() => notif.close(), 15000);
    } catch (e) { console.warn('Notification error:', e); }
}

function updateNotifBtn() {
    const btn = document.getElementById('notifBtn');
    if (notificationEnabled) {
        btn.innerHTML = '🔔 Уведомления включены';
        btn.classList.add('enabled');
    } else {
        btn.innerHTML = '🔕 Уведомления выключены';
        btn.classList.remove('enabled');
    }
}

document.getElementById('notifBtn').addEventListener('click', requestNotificationPermission);

const AppLock = (function () {
    let idleTimer = null;
    const IDLE_MS = 3 * 60 * 1000;
    function uidKey() { return 'osantix_lock_' + (currentUser ? currentUser.uid : 'anon'); }
    async function hashPin(pin) {
        const data = new TextEncoder().encode('osantix-lock:' + pin);
        const buf = await crypto.subtle.digest('SHA-256', data);
        return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
    }
    function isEnabled() { return !!localStorage.getItem(uidKey()); }
    async function setPin(pin) {
        if (!pin || pin.length < 4) { showToast('PIN должен быть не короче 4 символов'); return false; }
        localStorage.setItem(uidKey(), await hashPin(pin));
        showToast('🔐 PIN установлен', true);
        resetIdle();
        return true;
    }
    function disable() {
        if (!isEnabled()) { showToast('Блокировка не была включена'); return; }
        localStorage.removeItem(uidKey());
        if (idleTimer) { clearTimeout(idleTimer); idleTimer = null; }
        showToast('🔓 Блокировка отключена', true);
    }
    function lock() {
        if (!isEnabled()) { showToast('Сначала установите PIN'); return; }
        const ov = document.getElementById('appLockOverlay');
        const inp = document.getElementById('appLockInput');
        const err = document.getElementById('appLockError');
        if (err) err.textContent = '';
        if (inp) inp.value = '';
        if (ov) ov.classList.add('show');
        if (inp) setTimeout(() => inp.focus(), 60);
    }
    async function tryUnlock() {
        const inp = document.getElementById('appLockInput');
        const err = document.getElementById('appLockError');
        const pin = inp ? inp.value : '';
        if (!pin) return;
        const ok = (await hashPin(pin)) === localStorage.getItem(uidKey());
        if (ok) {
            const ov = document.getElementById('appLockOverlay');
            if (ov) ov.classList.remove('show');
            if (inp) inp.value = '';
            resetIdle();
        } else {
            if (err) err.textContent = 'Неверный PIN';
            if (inp) { inp.value = ''; inp.focus(); }
        }
    }
    function resetIdle() {
        if (idleTimer) clearTimeout(idleTimer);
        if (!isEnabled() || !currentUser) return;
        idleTimer = setTimeout(lock, IDLE_MS);
    }
    function bind() {
        const ub = document.getElementById('appLockUnlockBtn');
        if (ub) ub.addEventListener('click', tryUnlock);
        const inp = document.getElementById('appLockInput');
        if (inp) inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); tryUnlock(); } });
        const lo = document.getElementById('appLockLogoutBtn');
        if (lo) lo.addEventListener('click', () => { try { firebase.auth().signOut(); } catch (e) {} const ov = document.getElementById('appLockOverlay'); if (ov) ov.classList.remove('show'); });
        const setB = document.getElementById('lockSetBtn');
        if (setB) setB.addEventListener('click', async () => {
            const pin = prompt('Введите новый PIN (минимум 4 символа):');
            if (pin === null) return;
            const pin2 = prompt('Повторите PIN:');
            if (pin2 === null) return;
            if (pin !== pin2) { showToast('PIN не совпадают'); return; }
            await setPin(pin);
        });
        const disB = document.getElementById('lockDisableBtn');
        if (disB) disB.addEventListener('click', disable);
        const nowB = document.getElementById('lockNowBtn');
        if (nowB) nowB.addEventListener('click', lock);
        ['mousemove', 'keydown', 'click', 'touchstart'].forEach(ev => document.addEventListener(ev, function () {
            const ov = document.getElementById('appLockOverlay');
            if (ov && ov.classList.contains('show')) return;
            resetIdle();
        }, { passive: true }));
    }
    bind();
    return { lock: lock, isEnabled: isEnabled, resetIdle: resetIdle, setPin: setPin, disable: disable };
})();
window.AppLock = AppLock;

function fileToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

function compressImage(base64, maxSize = 800, quality = 0.8) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
            let w = img.width, h = img.height;
            if (w > maxSize) { h = (h * maxSize) / w; w = maxSize; }
            if (h > maxSize) { w = (w * maxSize) / h; h = maxSize; }
            const cvs = document.createElement('canvas');
            cvs.width = w; cvs.height = h;
            cvs.getContext('2d').drawImage(img, 0, 0, w, h);
            resolve(cvs.toDataURL('image/jpeg', quality));
        };
        img.onerror = reject;
        img.src = base64;
    });
}

function updateFavicon(base64) {
    const link = document.getElementById('favicon');
    if (link && base64 && base64.startsWith('data:image')) {
        link.href = base64;
    }
}
