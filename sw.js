/* OSANTIX - Service Worker
   Лёгкий офлайн-режим без сборки:
   - навигация (HTML): сеть вперёд, офлайн из кэша;
   - статика своего домена: сеть вперёд, офлайн из кэша;
   - Firebase и прочие чужие домены не кэшируются. */
'use strict';

var CACHE = 'osantix-v8';
var SHELL = ['./', './index.html', './404.html', './manifest.json', './icon.svg', './css/21-newyear.css', './js/features/61-newyear.js', './css/22-voice-notes.css', './js/core/18-rtdb-presence.js', './js/core/19-rtdb-chat-signals.js', './js/core/20-rtdb-calls.js', './js/core/21-quota-guard.js'];

self.addEventListener('install', function (e) {
    self.skipWaiting();
    e.waitUntil(caches.open(CACHE).then(function (c) {
        return c.addAll(SHELL).catch(function () { /* часть файлов может отсутствовать - не критично */ });
    }));
});

self.addEventListener('activate', function (e) {
    e.waitUntil(
        caches.keys().then(function (keys) {
            return Promise.all(keys.filter(function (k) { return k !== CACHE; })
                .map(function (k) { return caches.delete(k); }));
        }).then(function () { return self.clients.claim(); })
    );
});

self.addEventListener('fetch', function (e) {
    var req = e.request;
    if (req.method !== 'GET') return;
    var url = new URL(req.url);
    if (url.origin !== self.location.origin) return; // Firebase и CDN - мимо кэша

    if (req.mode === 'navigate') {
        e.respondWith(
            fetch(req).then(function (res) {
                // redirected (техперерыв увёл на maintenance.html) не кэшируем:
                // иначе офлайн главная открывалась бы заглушкой.
                if (res && res.ok && !res.redirected) {
                    var copy = res.clone();
                    caches.open(CACHE).then(function (c) { c.put(req, copy); });
                }
                return res;
            }).catch(function () {
                return caches.match(req).then(function (hit) {
                    return hit || caches.match('./index.html');
                });
            })
        );
        return;
    }

    // Сеть вперёд: онлайн всегда свежая версия, кэш только как офлайн-запас.
    e.respondWith(
        fetch(req).then(function (res) {
            if (res && res.ok) {
                var copy = res.clone();
                caches.open(CACHE).then(function (c) { c.put(req, copy); });
            }
            return res;
        }).catch(function () { return caches.match(req); })
    );
});
