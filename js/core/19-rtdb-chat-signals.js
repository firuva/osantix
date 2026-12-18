/* OSANTIX · «Печатает…», прочтение и реакции в Realtime Database
   Раньше «печатает» писался в Firestore каждые 1.5 секунды, прочтение —
   на каждое сообщение, реакции — на каждый тап. Это были крупные статьи
   расхода бесплатной квоты Firestore.
   Теперь эти сигналы идут через RTDB (без квоты на записи), а Firestore
   остаётся для сообщений, профилей и чатов.

   Структура в RTDB:
     typing/{chatId}/{uid}   = { ts, text }
     reads/{chatId}/{uid}    = timestamp последнего прочтения
     reactions/{chatId}/{mid}/{emoji}/{uid} = true */
(function () {
    'use strict';

    var TYPING_TTL_MS = 6000;      // сколько «печатает» живёт без обновления
    var TYPING_THROTTLE_MS = 2500; // не чаще одной записи на 2.5 с
    var lastWrite = 0;

    function rtdb() { return window.osxRtdb || null; }
    function chatIdFor(peer) {
        if (!currentUser || !peer) return null;
        return [currentUser.uid, peer].sort().join('_');
    }

    /* ---------- «Печатает…» ---------- */
    function publishTyping(text) {
        var d = rtdb();
        if (!d || !currentUser || !currentChatWith) return;
        if (window.__savedChat || currentChatWith === currentUser.uid) return;
        var now = Date.now();
        if (now - lastWrite < TYPING_THROTTLE_MS) return;
        lastWrite = now;
        var cid = chatIdFor(currentChatWith);
        if (!cid) return;
        try {
            d.ref('typing/' + cid + '/' + currentUser.uid).set({
                ts: now,
                text: String(text || '').slice(0, 500)
            }).catch(function () {});
        } catch (e) { /* no-op */ }
    }

    function stopTyping() {
        var d = rtdb();
        if (!d || !currentUser || !currentChatWith) return;
        var cid = chatIdFor(currentChatWith);
        if (!cid) return;
        try { d.ref('typing/' + cid + '/' + currentUser.uid).remove().catch(function () {}); } catch (e) {}
    }

    /** Подписка на «печатает» собеседника. */
    function watchTyping(peer, onChange) {
        var d = rtdb();
        if (!d || !peer) return function () {};
        var cid = chatIdFor(peer);
        if (!cid) return function () {};
        var ref = d.ref('typing/' + cid + '/' + peer);
        var cb = function (snap) {
            var v = snap.val() || null;
            var active = !!(v && v.ts && (Date.now() - v.ts) < TYPING_TTL_MS);
            try { onChange(active, (v && v.text) || ''); } catch (e) {}
        };
        try {
            ref.on('value', cb, function () {});
            return function () { try { ref.off('value', cb); } catch (e) {} };
        } catch (e) { return function () {}; }
    }

    /* ---------- Прочтение ---------- */
    function markRead(peer) {
        var d = rtdb();
        if (!d || !currentUser || !peer) return;
        var cid = chatIdFor(peer);
        if (!cid) return;
        try {
            d.ref('reads/' + cid + '/' + currentUser.uid).set(Date.now()).catch(function () {});
        } catch (e) {}
    }

    function watchReads(peer, onChange) {
        var d = rtdb();
        if (!d || !peer) return function () {};
        var cid = chatIdFor(peer);
        if (!cid) return function () {};
        var ref = d.ref('reads/' + cid + '/' + peer);
        var cb = function (snap) { try { onChange(Number(snap.val()) || 0); } catch (e) {} };
        try {
            ref.on('value', cb, function () {});
            return function () { try { ref.off('value', cb); } catch (e) {} };
        } catch (e) { return function () {}; }
    }

    /* ---------- Реакции ---------- */
    function setReaction(mid, emoji, on) {
        var d = rtdb();
        if (!d || !currentUser || !currentChatWith || !mid) return false;
        var cid = chatIdFor(currentChatWith);
        if (!cid) return false;
        try {
            var ref = d.ref('reactions/' + cid + '/' + mid + '/' + emoji + '/' + currentUser.uid);
            if (on) ref.set(true).catch(function () {});
            else ref.remove().catch(function () {});
            return true;
        } catch (e) { return false; }
    }

    function watchReactions(mid, onChange) {
        var d = rtdb();
        if (!d || !mid || !window.currentChatWith) return function () {};
        var cid = chatIdFor(window.currentChatWith);
        if (!cid) return function () {};
        var ref = d.ref('reactions/' + cid + '/' + mid);
        var cb = function (snap) { try { onChange(snap.val() || null); } catch (e) {} };
        try {
            ref.on('value', cb, function () {});
            return function () { try { ref.off('value', cb); } catch (e) {} };
        } catch (e) { return function () {}; }
    }

    /* ---------- Подключение к вводу и отправке ---------- */
    function bindInput() {
        var input = document.getElementById('messageInput');
        if (!input || input.dataset.osxTypingRtdb === '1') return;
        input.dataset.osxTypingRtdb = '1';
        input.addEventListener('input', function () { publishTyping(input.value); });
        // Отправка/очистка — снять «печатает» сразу
        var send = document.getElementById('sendBtn');
        if (send) send.addEventListener('click', function () { setTimeout(stopTyping, 300); });
        input.addEventListener('blur', function () { setTimeout(stopTyping, 800); });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindInput);
    else bindInput();
    setInterval(bindInput, 1500);

    window.__osxRtdbChat = {
        publishTyping: publishTyping,
        stopTyping: stopTyping,
        watchTyping: watchTyping,
        markRead: markRead,
        watchReads: watchReads,
        setReaction: setReaction,
        watchReactions: watchReactions,
        TYPING_TTL_MS: TYPING_TTL_MS
    };
}());
