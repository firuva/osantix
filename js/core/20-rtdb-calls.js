/* OSANTIX · Сигналинг звонков в Realtime Database
   Зачем: WebRTC шлёт десятки ICE-кандидатов за секунды, и каждый был
   отдельной записью в Firestore. Это самая частая запись в приложении.

   Модуль даёт тонкий адаптер с той же формой, что у Firestore-коллекции
   (`doc()`, `set`, `update`, `collection().add`, `onSnapshot`, `where`),
   чтобы в js/core/12-calls.js поменялась только одна строка: откуда
   брать коллекцию `calls`. */
(function () {
    'use strict';

    function rtdb() { return window.osxRtdb || null; }

    function newNodeId() {
        // Формат как у Firestore (20 символов), чтобы не менять верстку/логику.
        var chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
        var out = '';
        for (var i = 0; i < 20; i++) out += chars.charAt(Math.floor(Math.random() * chars.length));
        return out;
    }

    /** Документ звонка поверх RTDB. */
    function makeDoc(id) {
        var d = rtdb();
        var docId = id || newNodeId();
        var ref = function () { return d.ref('calls/' + docId); };

        return {
            id: docId,
            set: function (data) {
                // serverTimestamp в RTDB нет: подставляем текущее время.
                var clean = {};
                Object.keys(data || {}).forEach(function (k) {
                    var v = data[k];
                    if (v && v.constructor && v.constructor.name === 'FieldValue') clean[k] = Date.now();
                    else clean[k] = v;
                });
                return ref().set(clean);
            },
            update: function (data) {
                var clean = {};
                Object.keys(data || {}).forEach(function (k) {
                    var v = data[k];
                    if (v && v.constructor && v.constructor.name === 'FieldValue') clean[k] = Date.now();
                    else clean[k] = v;
                });
                return ref().update(clean);
            },
            get: function () {
                return ref().get().then(function (snap) {
                    return { exists: snap.exists(), data: function () { return snap.val(); } };
                });
            },
            onSnapshot: function (cb) {
                var handler = function (snap) {
                    // Форма совместимости с Firestore
                    cb({ exists: snap.exists(), data: function () { return snap.val(); } });
                };
                ref().on('value', handler);
                return function () { try { ref().off('value', handler); } catch (e) {} };
            },
            collection: function (sub) {
                var subRef = function () { return d.ref('calls/' + docId + '/' + sub); };
                return {
                    add: function (data) {
                        return subRef().push(data);
                    },
                    onSnapshot: function (cb) {
                        var known = {};
                        var handler = function (snap) {
                            var val = snap.val() || {};
                            var changes = [];
                            Object.keys(val).forEach(function (k) {
                                if (!known[k]) {
                                    known[k] = true;
                                    changes.push({ type: 'added', doc: { id: k, data: function () { return val[k]; } } });
                                }
                            });
                            if (changes.length) cb({ docChanges: function () { return changes; }, forEach: function (f) { Object.keys(val).forEach(function (k) { f({ id: k, data: function () { return val[k]; } }); }); } });
                        };
                        subRef().on('value', handler);
                        return function () { try { subRef().off('value', handler); } catch (e) {} };
                    }
                };
            }
        };
    }

    /** Коллекция звонков: doc(id?), where(...), и т.п. */
    function makeCollection() {
        var filters = [];
        var api = {
            doc: function (id) { return makeDoc(id); },
            add: function (data) { var doc = makeDoc(); return doc.set(data).then(function () { return doc; }); },
            where: function (field, op, value) {
                filters.push({ field: field, op: op, value: value });
                return api;
            },
            onSnapshot: function (cb, errCb) {
                var d = rtdb();
                var ref = d.ref('calls');
                var seen = {};
                var handler = function (snap) {
                    var all = snap.val() || {};
                    var changes = [];
                    Object.keys(all).forEach(function (id) {
                        var item = all[id];
                        if (!item) return;
                        // Применяем фильтры вручную (у RTDB нет составных where)
                        var ok = filters.every(function (f) {
                            if (f.op === '==') return item[f.field] === f.value;
                            return true;
                        });
                        if (!ok) return;
                        if (!seen[id]) {
                            seen[id] = true;
                            changes.push({ type: 'added', doc: { id: id, data: function () { return item; } } });
                        }
                    });
                    if (changes.length) {
                        try {
                            cb({ docChanges: function () { return changes; }, forEach: function (f) { changes.forEach(function (c) { f(c.doc); }); } });
                        } catch (e) {}
                    }
                };
                try {
                    ref.on('value', handler, function (e) { if (errCb) errCb(e); });
                    return function () { try { ref.off('value', handler); } catch (e) {} };
                } catch (e) {
                    if (errCb) errCb(e);
                    return function () {};
                }
            }
        };
        return api;
    }

    /** Возвращает объект, совместимый с `db.collection('calls')`. */
    function calls() {
        return rtdb() ? makeCollection() : null;
    }

    window.__osxCallsDb = {
        collection: calls,
        available: function () { return !!rtdb(); }
    };
}());
