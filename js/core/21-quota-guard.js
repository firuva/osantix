/* OSANTIX · Защита от исчерпанной квоты Firestore
   Бесплатный тариф Firestore ограничивает число операций в сутки. Когда лимит
   исчерпан, чтение ещё работает, а запись отвечает ошибкой `resource-exhausted`.
   В этом состоянии приложение выглядит рабочим, но ничего не сохраняет.

   Логика простая:
   · при входе делаем одну маленькую проверочную запись;
   · если база ответила «квота исчерпана» — уводим на экран техперерыва
     (maintenance.html?reason=quota), как при обычном техперерыве;
   · если квота в порядке — пускаем в приложение и больше не мешаем;
   · если квота кончилась во время работы — ловим ошибку любой записи
     и тоже уводим на техперерыв. */
(function () {
    'use strict';

    var MAINT = 'maintenance.html?reason=quota';
    var GUARD_KEY = 'osx_quota_redirect_at';
    var ANTILOOP_MS = 20000;   // не чаще одного редиректа за 20 секунд

    function onMaintenancePage() {
        return /maintenance\.html/i.test(location.pathname);
    }

    /** Это ошибка исчерпанной квоты? */
    function isQuotaError(e) {
        if (!e) return false;
        var code = String(e.code || '').toLowerCase();
        if (code.indexOf('resource-exhausted') >= 0) return true;
        var msg = String(e.message || '');
        // В логах Firebase пишет «Quota exceeded» без кода
        return /quota/i.test(msg) && /exceed|exhaust|limit/i.test(msg);
    }

    function redirectToMaintenance() {
        if (onMaintenancePage()) return;
        try {
            var last = Number(sessionStorage.getItem(GUARD_KEY) || 0);
            if (last && (Date.now() - last) < ANTILOOP_MS) return; // защита от петли
            sessionStorage.setItem(GUARD_KEY, String(Date.now()));
        } catch (e) { /* приватный режим */ }
        try { location.replace(MAINT); }
        catch (e) { location.href = MAINT; }
    }

    /** Пропускаем промис через проверку квоты, не меняя его результат. */
    function tap(promise) {
        try {
            return Promise.resolve(promise).then(
                function (v) { return v; },
                function (e) {
                    if (isQuotaError(e)) redirectToMaintenance();
                    throw e; // остальные обработчики должны увидеть ошибку как раньше
                }
            );
        } catch (e) { return promise; }
    }

    /** Оборачиваем методы записи Firestore, чтобы ловить ошибку в любом месте. */
    function patchPrototypes() {
        try {
            if (typeof db === 'undefined' || !db) return;

            var docProto = Object.getPrototypeOf(db.collection('__probe__').doc('__probe__'));
            ['set', 'update', 'delete'].forEach(function (name) {
                var orig = docProto[name];
                if (typeof orig !== 'function' || orig.__osxQuotaTap) return;
                var wrapped = function () { return tap(orig.apply(this, arguments)); };
                wrapped.__osxQuotaTap = true;
                docProto[name] = wrapped;
            });

            var colProto = Object.getPrototypeOf(db.collection('__probe__'));
            var addOrig = colProto.add;
            if (typeof addOrig === 'function' && !addOrig.__osxQuotaTap) {
                var addWrapped = function () { return tap(addOrig.apply(this, arguments)); };
                addWrapped.__osxQuotaTap = true;
                colProto.add = addWrapped;
            }

            var batchProto = null;
            try { batchProto = Object.getPrototypeOf(db.batch()); } catch (e) {}
            if (batchProto && typeof batchProto.commit === 'function' && !batchProto.commit.__osxQuotaTap) {
                var comOrig = batchProto.commit;
                var comWrapped = function () { return tap(comOrig.apply(this, arguments)); };
                comWrapped.__osxQuotaTap = true;
                batchProto.commit = comWrapped;
            }
        } catch (e) { /* не критично */ }
    }

    /**
     * Одна проверочная запись: если квота исчерпана — уводим на техперерыв.
     * Пишем только `lastSeen` в свой профиль: это осмысленное поле, не мусор.
     */
    /* Firestore ретраит запись минутами, поэтому ждать отклонения промиса
       бессмысленно: вход зависнет. Ждём короткое время, а об исчерпанной квоте
       узнаём из консоли SDK (см. watchConsole) — она пишет это сразу. */
    var PROBE_TIMEOUT_MS = 4000;

    function probe(uid) {
        return new Promise(function (resolve) {
            var settled = false;
            var finish = function (ok) { if (settled) return; settled = true; resolve(ok); };

            try {
                if (typeof db === 'undefined' || !db || !uid) { finish(true); return; }
                if (quotaSeen) { redirectToMaintenance(); finish(false); return; }
                var ref = db.collection('users').doc(uid);
                var p;
                try {
                    p = ref.set({ lastSeen: Date.now() }, { merge: true });
                } catch (e) {
                    p = ref.update({ lastSeen: Date.now() });
                }
                Promise.resolve(p).then(
                    function () { finish(true); },
                    function (e) {
                        if (isQuotaError(e)) { redirectToMaintenance(); finish(false); return; }
                        finish(true);
                    }
                );
            } catch (e) { finish(true); return; }

            // Таймаут: либо сеть медленная, либо SDK ретраит квоту.
            // Второй случай ловит watchConsole — он выставит quotaSeen и уведёт сам.
            setTimeout(function () {
                if (quotaSeen) { redirectToMaintenance(); finish(false); return; }
                finish(true);
            }, PROBE_TIMEOUT_MS);
        });
    }

    /* Главный детектор: SDK сам печатает "resource-exhausted / Quota exceeded"
       в консоль в момент отказа, ещё до ретраев. Оттуда и узнаём. */
    var quotaSeen = false;
    function watchConsole() {
        try {
            ['error', 'warn'].forEach(function (level) {
                var orig = console[level];
                if (typeof orig !== 'function' || orig.__osxQuotaWatch) return;
                var wrapped = function () {
                    try {
                        var text = Array.prototype.map.call(arguments, function (a) {
                            if (typeof a === 'string') return a;
                            if (a && a.message) return String(a.message);
                            if (a && a.code) return String(a.code);
                            return '';
                        }).join(' ');
                        if (!quotaSeen && /quota/i.test(text) && /exceed|exhaust/i.test(text)) {
                            quotaSeen = true;
                            redirectToMaintenance();
                        }
                    } catch (e) { /* no-op */ }
                    return orig.apply(console, arguments);
                };
                wrapped.__osxQuotaWatch = true;
                console[level] = wrapped;
            });
        } catch (e) { /* no-op */ }
    }
    watchConsole();

    // Ловим и «сырые» необработанные отказы Firestore
    try {
        window.addEventListener('unhandledrejection', function (ev) {
            if (ev && ev.reason && isQuotaError(ev.reason)) redirectToMaintenance();
        });
    } catch (e) { /* no-op */ }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', patchPrototypes);
    } else {
        patchPrototypes();
    }

    window.__osxQuota = {
        probe: probe,
        isQuotaError: isQuotaError,
        quotaSeen: function () { return !!quotaSeen; },
        redirectToMaintenance: redirectToMaintenance,
        wasRedirected: function () {
            try { return !!sessionStorage.getItem(GUARD_KEY); } catch (e) { return false; }
        }
    };
}());
