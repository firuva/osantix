/* OSANTIX · Проверка технического перерыва (appConfig/maintenance)
   Принцип: fail-open — любая ошибка чтения означает, что приложение работает.
   Зависимости: firebase compat SDK (app, auth, firestore), загруженные до этого файла. */
(function () {
    'use strict';

    var DOC_PATH = ['appConfig', 'maintenance'];
    var CHECK_INTERVAL_MS = 120000;
    var OVERLAY_ID = 'osxMaintenanceOverlay';
    var DEFAULT_MESSAGE = 'Мы обновляем OSANTIX и скоро вернёмся. Спасибо за терпение!';
    var SOON_TEXT = 'Вот-вот вернёмся';
    var STYLE_ID = 'osxMaintenanceStyle';

    var tickHandle = null;
    var intervalHandle = null;
    var overlayEl = null;
    var currentUntil = null;
    var checking = false;

    /* ---------- утилиты ---------- */

    function safeAuth() {
        try {
            if (typeof firebase === 'undefined' || typeof firebase.auth !== 'function') return null;
            return firebase.auth();
        } catch (e) {
            return null;
        }
    }

    function safeUid() {
        try {
            return (safeAuth().currentUser || {}).uid || null;
        } catch (e) {
            return null;
        }
    }

    function safeDb() {
        try {
            if (typeof firebase === 'undefined' || typeof firebase.firestore !== 'function') return null;
            return firebase.firestore();
        } catch (e) {
            return null;
        }
    }

    function toMillis(value) {
        try {
            if (value === null || value === undefined) return null;
            if (typeof value === 'number' && isFinite(value)) {
                return value > 1e12 ? value : value * 1000;
            }
            if (typeof value === 'string') {
                var parsed = Date.parse(value);
                return isNaN(parsed) ? null : parsed;
            }
            if (typeof value === 'object') {
                if (typeof value.toMillis === 'function') return value.toMillis();
                if (typeof value.seconds === 'number') return value.seconds * 1000;
                if (typeof value._seconds === 'number') return value._seconds * 1000;
                if (value instanceof Date) return value.getTime();
                if (typeof value.getTime === 'function') return value.getTime();
            }
        } catch (e) { /* no-op */ }
        return null;
    }

    function pad(n) {
        return (n < 10 ? '0' : '') + n;
    }

    function formatRemaining(msLeft) {
        var total = Math.max(0, Math.ceil(msLeft / 1000));
        var days = Math.floor(total / 86400);
        var hours = Math.floor((total % 86400) / 3600);
        var minutes = Math.floor((total % 3600) / 60);
        var seconds = total % 60;
        if (days > 0) {
            return days + ' д ' + pad(hours) + ':' + pad(minutes) + ':' + pad(seconds);
        }
        return pad(hours) + ':' + pad(minutes) + ':' + pad(seconds);
    }

    /* ---------- доступ (allow-list / админ) ---------- */

    function isAllowedByUidList(uid, allowUid) {
        try {
            if (!uid || !allowUid) return false;
            if (!Array.isArray(allowUid)) {
                // Строка: один UID или несколько через запятую/пробел.
                return String(allowUid).split(/[\s,;]+/).indexOf(uid) !== -1;
            }
            for (var i = 0; i < allowUid.length; i++) {
                if (allowUid[i] && String(allowUid[i]) === uid) return true;
            }
        } catch (e) { /* no-op */ }
        return false;
    }

    function checkAdmin(uid) {
        return new Promise(function (resolve) {
            try {
                var db = safeDb();
                if (!uid || !db) {
                    resolve(false);
                    return;
                }
                db.collection('users').doc(uid).get()
                    .then(function (snap) {
                        try {
                            resolve(!!(snap && snap.exists && snap.data() && snap.data().admin === true));
                        } catch (e) {
                            resolve(false);
                        }
                    })
                    .catch(function () { resolve(false); });
            } catch (e) {
                resolve(false);
            }
        });
    }

    /* ---------- оверлей ---------- */

    function injectStyles() {
        try {
            if (document.getElementById(STYLE_ID)) return;
            var style = document.createElement('style');
            style.id = STYLE_ID;
            style.textContent = [
                '#osxMaintenanceOverlay{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;',
                'padding:24px;background:#17212b;color:#e9edf1;',
                'font-family:system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;',
                'background-image:radial-gradient(circle at 50% 0%,rgba(88,101,242,.16),transparent 55%),',
                'radial-gradient(circle at 0% 100%,rgba(88,101,242,.08),transparent 40%);',
                'opacity:0;transition:opacity .35s ease;-webkit-font-smoothing:antialiased;}',
                '#osxMaintenanceOverlay.osx-mnt-visible{opacity:1;}',
                '#osxMaintenanceOverlay *{box-sizing:border-box;}',
                '#osxMaintenanceOverlay .osx-mnt-card{width:100%;max-width:480px;text-align:center;',
                'background:#1e2c3a;border:1px solid #2b3a4a;border-radius:20px;padding:40px 32px 32px;',
                'box-shadow:0 18px 48px rgba(0,0,0,.38);transform:translateY(12px);transition:transform .35s ease;}',
                '#osxMaintenanceOverlay.osx-mnt-visible .osx-mnt-card{transform:translateY(0);}',
                '#osxMaintenanceOverlay .osx-mnt-icon{width:80px;height:80px;margin:0 auto 22px;border-radius:24px;',
                'display:flex;align-items:center;justify-content:center;font-size:32px;color:#5865f2;',
                'background:linear-gradient(160deg,rgba(88,101,242,.28),rgba(88,101,242,.1));',
                'border:1px solid rgba(88,101,242,.4);}',
                '#osxMaintenanceOverlay .osx-mnt-title{margin:0;font-size:24px;font-weight:700;letter-spacing:-.01em;}',
                '#osxMaintenanceOverlay .osx-mnt-message{margin:14px 0 0;font-size:15px;line-height:1.6;',
                'color:#8a9aa9;white-space:pre-line;overflow-wrap:anywhere;}',
                '#osxMaintenanceOverlay .osx-mnt-timer{margin:24px auto 0;display:inline-flex;flex-direction:column;',
                'align-items:center;gap:6px;padding:14px 26px;border-radius:14px;background:rgba(0,0,0,.22);',
                'border:1px solid #2b3a4a;min-height:72px;justify-content:center;}',
                '#osxMaintenanceOverlay .osx-mnt-timer[hidden]{display:none;}',
                '#osxMaintenanceOverlay .osx-mnt-timer-label{font-size:11px;font-weight:600;letter-spacing:.14em;',
                'text-transform:uppercase;color:#8a9aa9;}',
                '#osxMaintenanceOverlay .osx-mnt-timer-value{font-size:26px;font-weight:700;',
                'font-variant-numeric:tabular-nums;letter-spacing:.02em;}',
                '#osxMaintenanceOverlay .osx-mnt-timer-value.is-soon{color:#7ee2a8;}',
                '#osxMaintenanceOverlay .osx-mnt-actions{margin-top:28px;display:flex;gap:12px;justify-content:center;flex-wrap:wrap;}',
                '#osxMaintenanceOverlay .osx-mnt-btn{appearance:none;border:1px solid transparent;font-family:inherit;',
                'font-size:15px;font-weight:600;padding:13px 24px;border-radius:14px;cursor:pointer;display:inline-flex;',
                'align-items:center;justify-content:center;gap:10px;text-decoration:none;',
                'transition:background-color .18s ease,border-color .18s ease,transform .18s ease;',
                '-webkit-tap-highlight-color:transparent;}',
                '#osxMaintenanceOverlay .osx-mnt-btn:active{transform:scale(.97);}',
                '#osxMaintenanceOverlay .osx-mnt-btn:focus-visible{outline:2px solid #5865f2;outline-offset:3px;}',
                '#osxMaintenanceOverlay .osx-mnt-btn-primary{background:#5865f2;color:#fff;',
                'box-shadow:0 10px 28px rgba(88,101,242,.3);}',
                '#osxMaintenanceOverlay .osx-mnt-btn-primary:hover{background:#4752c4;}',
                '#osxMaintenanceOverlay .osx-mnt-btn-primary:disabled{opacity:.65;cursor:default;}',
                '#osxMaintenanceOverlay .osx-mnt-btn-ghost{background:transparent;color:#e9edf1;border-color:#2b3a4a;}',
                '#osxMaintenanceOverlay .osx-mnt-btn-ghost:hover{background:#232e3c;}',
                '#osxMaintenanceOverlay .osx-mnt-brand{margin-top:32px;font-size:12px;font-weight:600;',
                'letter-spacing:.14em;text-transform:uppercase;color:#8a9aa9;opacity:.75;}',
                '@media (max-width:520px){',
                '#osxMaintenanceOverlay{padding:16px;}',
                '#osxMaintenanceOverlay .osx-mnt-card{padding:32px 20px 24px;border-radius:16px;}',
                '#osxMaintenanceOverlay .osx-mnt-actions{flex-direction:column;}',
                '#osxMaintenanceOverlay .osx-mnt-btn{width:100%;}',
                '#osxMaintenanceOverlay .osx-mnt-icon{width:68px;height:68px;font-size:26px;border-radius:20px;}',
                '#osxMaintenanceOverlay .osx-mnt-timer-value{font-size:22px;}}',
                '@media (prefers-reduced-motion:reduce){',
                '#osxMaintenanceOverlay,#osxMaintenanceOverlay .osx-mnt-card{transition:none;}',
                '#osxMaintenanceOverlay .osx-mnt-btn{transition:none;}',
                '#osxMaintenanceOverlay .osx-mnt-btn:active{transform:none;}}'
            ].join('');
            (document.head || document.documentElement).appendChild(style);
        } catch (e) { /* no-op */ }
    }

    function stopTimer() {
        try {
            if (tickHandle) {
                clearInterval(tickHandle);
                tickHandle = null;
            }
        } catch (e) { /* no-op */ }
    }

    function startTimer(untilMillis, root) {
        stopTimer();
        if (!untilMillis) return;
        var valueEl = null;
        try {
            valueEl = root
                ? root.querySelector('.osx-mnt-timer-value')
                : document.getElementById('osxMntTimerValue');
        } catch (e) {
            valueEl = null;
        }
        if (!valueEl) return;

        var render = function () {
            try {
                var left = untilMillis - Date.now();
                if (left <= 0) {
                    valueEl.textContent = SOON_TEXT;
                    valueEl.classList.add('is-soon');
                    stopTimer();
                    return;
                }
                valueEl.classList.remove('is-soon');
                valueEl.textContent = formatRemaining(left);
            } catch (e) { /* no-op */ }
        };

        render();
        if (untilMillis - Date.now() > 0) {
            tickHandle = setInterval(render, 1000);
        }
    }

    function removeOverlay() {
        try {
            stopTimer();
            var el = document.getElementById(OVERLAY_ID);
            if (el && el.parentNode) el.parentNode.removeChild(el);
            overlayEl = null;
            currentUntil = null;
            try {
                document.documentElement.style.removeProperty('overflow');
                document.body.style.removeProperty('overflow');
            } catch (e) { /* no-op */ }
        } catch (e) { /* no-op */ }
    }

    function showOverlay(message, untilMillis) {
        try {
            if (document.getElementById(OVERLAY_ID)) return;

            injectStyles();

            var overlay = document.createElement('div');
            overlay.id = OVERLAY_ID;
            overlay.setAttribute('role', 'dialog');
            overlay.setAttribute('aria-modal', 'true');
            overlay.setAttribute('aria-label', 'Технический перерыв');

            var card = document.createElement('div');
            card.className = 'osx-mnt-card';

            var icon = document.createElement('div');
            icon.className = 'osx-mnt-icon';
            icon.setAttribute('aria-hidden', 'true');
            icon.textContent = '\u2699';

            var title = document.createElement('h2');
            title.className = 'osx-mnt-title';
            title.textContent = 'Технический перерыв';

            var msg = document.createElement('p');
            msg.className = 'osx-mnt-message';
            msg.textContent = (typeof message === 'string' && message.trim()) ? message : DEFAULT_MESSAGE;

            var timerBox = document.createElement('div');
            timerBox.className = 'osx-mnt-timer';
            timerBox.id = 'osxMntTimer';
            timerBox.hidden = true;

            var timerLabel = document.createElement('span');
            timerLabel.className = 'osx-mnt-timer-label';
            timerLabel.textContent = 'До возвращения';

            var timerValue = document.createElement('span');
            timerValue.className = 'osx-mnt-timer-value';
            timerValue.id = 'osxMntTimerValue';
            timerValue.textContent = '--:--';

            timerBox.appendChild(timerLabel);
            timerBox.appendChild(timerValue);

            var actions = document.createElement('div');
            actions.className = 'osx-mnt-actions';

            var retry = document.createElement('button');
            retry.type = 'button';
            retry.className = 'osx-mnt-btn osx-mnt-btn-primary';
            retry.id = 'osxMntRetry';
            retry.textContent = 'Проверить снова';
            retry.addEventListener('click', function () {
                try {
                    retry.disabled = true;
                    retry.textContent = 'Проверяем…';
                } catch (e) { /* no-op */ }
                check({ manual: true });
            });

            var exit = document.createElement('button');
            exit.type = 'button';
            exit.className = 'osx-mnt-btn osx-mnt-btn-ghost';
            exit.textContent = 'Выйти';
            exit.addEventListener('click', function () {
                try {
                    var auth = safeAuth();
                    if (auth && typeof auth.signOut === 'function') {
                        auth.signOut().then(function () {
                            window.location.reload();
                        }).catch(function () {
                            window.location.reload();
                        });
                    } else {
                        window.location.reload();
                    }
                } catch (e) {
                    try { window.location.reload(); } catch (e2) { /* no-op */ }
                }
            });

            actions.appendChild(retry);
            actions.appendChild(exit);

            var brand = document.createElement('div');
            brand.className = 'osx-mnt-brand';
            brand.textContent = 'OSANTIX';

            card.appendChild(icon);
            card.appendChild(title);
            card.appendChild(msg);
            card.appendChild(timerBox);
            card.appendChild(actions);
            card.appendChild(brand);
            overlay.appendChild(card);

            (document.body || document.documentElement).appendChild(overlay);
            overlayEl = overlay;

            try {
                document.documentElement.style.setProperty('overflow', 'hidden');
                document.body.style.setProperty('overflow', 'hidden');
            } catch (e) { /* no-op */ }

            requestAnimationFrame(function () {
                try { overlay.classList.add('osx-mnt-visible'); } catch (e) { /* no-op */ }
            });

            currentUntil = untilMillis || null;
            if (currentUntil) {
                timerBox.hidden = false;
                startTimer(currentUntil, overlay);
            }
        } catch (e) {
            /* не смогли показать оверлей — приложение продолжает работать */
        }
    }

    function updateOverlay(message, untilMillis) {
        try {
            var el = document.getElementById(OVERLAY_ID);
            if (!el) {
                showOverlay(message, untilMillis);
                return;
            }
            var msgEl = el.querySelector('.osx-mnt-message');
            var timerBox = el.querySelector('.osx-mnt-timer');
            var retry = el.querySelector('.osx-mnt-btn-primary');

            if (msgEl) {
                msgEl.textContent = (typeof message === 'string' && message.trim()) ? message : DEFAULT_MESSAGE;
            }
            if (retry) {
                retry.disabled = false;
                retry.textContent = 'Проверить снова';
            }
            if (timerBox) {
                if (untilMillis) {
                    timerBox.hidden = false;
                    currentUntil = untilMillis;
                    startTimer(untilMillis, el);
                } else {
                    stopTimer();
                    timerBox.hidden = true;
                    currentUntil = null;
                }
            }
        } catch (e) {
            removeOverlay();
            showOverlay(message, untilMillis);
        }
    }

    /* ---------- проверка ---------- */

    function applyConfig(data) {
        try {
            if (!data || data.enabled !== true) {
                removeOverlay();
                return;
            }

            var uid = safeUid();
            var allowUid = data.allowUid;
            var message = data.message;
            var untilMillis = toMillis(data.until);

            if (isAllowedByUidList(uid, allowUid)) {
                removeOverlay();
                return;
            }

            checkAdmin(uid).then(function (isAdmin) {
                try {
                    if (isAdmin) {
                        removeOverlay();
                        return;
                    }
                    if (data.redirect === true) {
                        try {
                            window.location.replace('maintenance.html');
                        } catch (e) { /* no-op */ }
                        return;
                    }
                    updateOverlay(message, untilMillis);
                } catch (e) {
                    /* fail-open */
                }
            });
        } catch (e) {
            /* fail-open */
        }
    }

    function check(options) {
        var manual = !!(options && options.manual);
        if (checking && !manual) return Promise.resolve();
        checking = true;

        return new Promise(function (resolve) {
            var done = function () {
                checking = false;
                resolve();
            };
            try {
                var db = safeDb();
                if (!db) {
                    try { removeOverlay(); } catch (e) { /* no-op */ }
                    done();
                    return;
                }
                db.collection(DOC_PATH[0]).doc(DOC_PATH[1]).get()
                    .then(function (snap) {
                        try {
                            if (snap && snap.exists) {
                                applyConfig(snap.data());
                            } else {
                                removeOverlay();
                            }
                        } catch (e) {
                            /* fail-open */
                        }
                        done();
                    })
                    .catch(function () {
                        /* fail-open: ошибка чтения = приложение работает */
                        try { removeOverlay(); } catch (e) { /* no-op */ }
                        done();
                    });
            } catch (e) {
                try { removeOverlay(); } catch (e2) { /* no-op */ }
                done();
            }
        });
    }

    window.__osxMaintenance = { check: check };

    /* При redirect:true проверка при загрузке идёт до восстановления сессии
       (uid ещё null), и разрешённого пользователя тоже уводило бы на
       maintenance.html. Поэтому перед редиректом ждём onAuthStateChanged. */
    function whenUidKnown(cb) {
        try {
            var auth = safeAuth();
            if (!auth) { cb(false); return; }
            if (auth.currentUser) { cb(false); return; }
            var settled = false;
            var finish = function () {
                if (settled) return;
                settled = true;
                cb(true);
            };
            setTimeout(finish, 4000);
            auth.onAuthStateChanged(function () { finish(); });
        } catch (e) { cb(false); }
    }

    try {
        if (window.__osxMaintenanceStarted) return;
        window.__osxMaintenanceStarted = true;

        var start = function () {
            try {
                whenUidKnown(function () {
                    try {
                        check({ manual: false });
                        intervalHandle = setInterval(function () {
                            check({ manual: false });
                        }, CHECK_INTERVAL_MS);
                    } catch (e) { /* fail-open */ }
                });
            } catch (e) { /* fail-open */ }
        };

        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', start);
        } else {
            start();
        }
    } catch (e) {
        /* fail-open */
    }
})();
