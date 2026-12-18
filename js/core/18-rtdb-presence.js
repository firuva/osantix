/* OSANTIX · Присутствие в Realtime Database
   Зачем: статус «в сети» писался в Firestore каждые 35 секунд — это ~2500 записей
   в сутки на одного человека и главная причина исчерпания бесплатной квоты.
   Теперь статус живёт в RTDB: там нет квоты на записи, а onDisconnect гасит
   статус мгновенно, даже если вкладку закрыли аварийно.

   Firestore остаётся для сообщений, профилей и чатов. */
(function () {
    'use strict';

    var HEARTBEAT_MS = 90000;          // раз в 1.5 минуты вместо 35 секунд
    var ONLINE_WINDOW_MS = 180000;     // считаем «в сети», если heartbeat был < 3 минут назад
    var path = function (uid) { return 'presence/' + uid; };

    var started = false;
    var heartbeat = null;
    var connRef = null;
    var myUid = null;
    var cache = {};                    // uid -> { online, lastSeen, device }
    var subs = {};                     // uid -> unsubscribe
    var connUnsub = null;

    function rtdb() { return window.osxRtdb || null; }

    function isHidden() {
        try { return document.hidden; } catch (e) { return false; }
    }

    function invisible() {
        try { return localStorage.getItem('osantix_invisible_' + myUid) === '1'; } catch (e) { return false; }
    }

    function payload() {
        // В невидимке пишем только «офлайн»: так статус остаётся скрытым.
        if (invisible()) return { online: false, lastSeen: Date.now(), device: null };
        return {
            online: true,
            lastSeen: Date.now(),
            device: (typeof osxDetectDevice === 'function') ? osxDetectDevice() : null
        };
    }

    function writeNow() {
        var d = rtdb();
        if (!myUid) {
            try { myUid = (typeof currentUser !== 'undefined' && currentUser && currentUser.uid) || null; } catch (e) {}
        }
        if (!d || !myUid) return;
        var p = payload();
        // Кэш обновляем сразу: свой статус тоже должен читаться через get().
        cache[myUid] = p;
        try {
            d.ref(path(myUid)).set(p).catch(function () {});
        } catch (e) { /* no-op */ }
    }

    /** Начать публиковать свой статус. */
    function start(uid) {
        var d = rtdb();
        if (!d || !uid) return;
        if (started && myUid === uid) return;
        stop();
        myUid = uid;
        started = true;

        try {
            // Как только пропадёт связь или закроется вкладка — статус гаснет сам.
            var ref = d.ref(path(uid));
            ref.onDisconnect().set({ online: false, lastSeen: Date.now(), device: null });
            cache[uid] = payload();
            ref.set(cache[uid]).catch(function () {});
        } catch (e) { /* no-op */ }

        // Слушаем и собственный узел: так кэш всегда актуален, а get(uid) работает.
        try { watch(uid); } catch (e) { /* no-op */ }

        heartbeat = setInterval(function () {
            if (isHidden() || invisible()) {
                // Вкладка не видна: не жжём записи, но статус истечёт по lastSeen.
                if (invisible()) writeNow();
                return;
            }
            writeNow();
        }, HEARTBEAT_MS);

        if (!window.__osxPresenceVisBound) {
            window.__osxPresenceVisBound = true;
            document.addEventListener('visibilitychange', function () {
                if (!document.hidden) writeNow();
            });
            window.addEventListener('focus', function () { writeNow(); });
            window.addEventListener('beforeunload', function () {
                try { rtdb().ref(path(myUid)).set({ online: false, lastSeen: Date.now(), device: null }); } catch (e) {}
            });
        }

        // Отдельно следим за обрывом связи: после reconnect сразу публикуем себя.
        try {
            if (connUnsub) connUnsub();
            connRef = d.ref('.info/connected');
            var cb = function (snap) { if (snap.val() === true) writeNow(); };
            connRef.on('value', cb);
            connUnsub = function () { try { connRef.off('value', cb); } catch (e) {} };
        } catch (e) { /* no-op */ }
    }

    function stop() {
        if (heartbeat) { clearInterval(heartbeat); heartbeat = null; }
        if (connUnsub) { try { connUnsub(); } catch (e) {} connUnsub = null; }
        started = false;
    }

    /** Считать «в сети» по нашим правилам. */
    function isOnline(p) {
        if (!p) return false;
        if (p.online === false) return false;
        var ls = Number(p.lastSeen) || 0;
        if (!ls) return !!p.online;
        return (Date.now() - ls) < ONLINE_WINDOW_MS;
    }

    /** Текущие данные присутствия из кэша (может быть null). */
    function get(uid) { return cache[uid] || null; }

    /** Подписка на присутствие собеседника. */
    function watch(uid, onUpdate) {
        var d = rtdb();
        if (!d || !uid) return function () {};
        if (subs[uid]) return subs[uid];
        try {
            var ref = d.ref(path(uid));
            var cb = function (snap) {
                var v = snap.val() || null;
                cache[uid] = v;
                if (typeof onUpdate === 'function') {
                    try { onUpdate(v, isOnline(v)); } catch (e) {}
                }
            };
            ref.on('value', cb, function () { /* нет прав/сети - молча */ });
            subs[uid] = function () { try { ref.off('value', cb); } catch (e) {} delete subs[uid]; };
            return subs[uid];
        } catch (e) { return function () {}; }
    }

    function unwatch(uid) {
        if (subs[uid]) { try { subs[uid](); } catch (e) {} }
    }

    function unwatchAll() {
        Object.keys(subs).forEach(unwatch);
    }

    /* Модуль грузится позже авторизации, поэтому подписываемся на auth сами:
       иначе при восстановленной сессии presence не успевал стартовать. */
    try {
        if (window.firebase && firebase.auth) {
            firebase.auth().onAuthStateChanged(function (u) {
                if (u && u.uid) start(u.uid);
                else stop();
            });
        }
    } catch (e) { /* no-op */ }

    window.__osxPresence = {
        start: start,
        stop: stop,
        get: get,
        watch: watch,
        unwatch: unwatch,
        unwatchAll: unwatchAll,
        isOnline: isOnline,
        writeNow: writeNow,
        ONLINE_WINDOW_MS: ONLINE_WINDOW_MS
    };
}());
