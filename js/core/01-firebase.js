/* OSANTIX · Инициализация Firebase, персистентность, кэш Firestore
   Модуль выделен из основного скрипта без изменения логики. */
const firebaseConfig = {
    apiKey: "AIzaSyCPlL4o7mLI9LFOS23ofnLaO-2FRb5gh1M",
    authDomain: "messenger-osantix.firebaseapp.com",
    projectId: "messenger-osantix",
    storageBucket: "messenger-osantix.firebasestorage.app",
    messagingSenderId: "896664125874",
    appId: "1:896664125874:web:65acdbf4745c145052e4ab",
    // Realtime Database: присутствие, «печатает», прочтение, реакции.
    databaseURL: "https://messenger-osantix-default-rtdb.europe-west1.firebasedatabase.app"
};

firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();
// Realtime Database: присутствие, «печатает», прочтение, реакции, сигналинг звонков.
// Firestore остаётся для сообщений, профилей и всего, где нужны запросы.
const rtdb = (function () {
    try {
        if (typeof firebase.database !== 'function') return null;
        // URL задан в firebaseConfig.databaseURL; аргумент не передаём,
        // иначе compat-SDK считает его app-инстансом и падает.
        var d = firebase.database();
        return (d && typeof d.ref === 'function') ? d : null;
    } catch (e) { console.warn('RTDB недоступна:', e); return null; }
})();
window.osxRtdb = rtdb;

const APP_VERSION = 'telegram-1.0';
window.__OSX_BUILD = 'build-4-presence-fix';

(async function setupAuthPersistence() {
    try {
        const P = firebase.auth && firebase.auth.Auth && firebase.auth.Auth.Persistence;
        if (!P) return;
        for (const mode of [P.LOCAL, P.SESSION, P.NONE]) {
            try { await auth.setPersistence(mode); return; } catch (_) {}
        }
    } catch (_) {}
})();

(function setupFirestoreCache() {
    const fs = firebase.firestore;
    if (!fs || typeof fs.persistentLocalCache !== 'function') return; 
    let tabManager;
    try {
        if (typeof fs.persistentMultipleTabManager === 'function') tabManager = fs.persistentMultipleTabManager();
    } catch (_) {  }
    const cacheObj = fs.persistentLocalCache(tabManager ? { tabManager } : {});
    
    try { db.settings({ localCache: cacheObj }); return; } catch (_) {}
    try { db.settings({ cache: cacheObj }); return; } catch (_) {  }
})();
