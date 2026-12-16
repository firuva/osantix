/* OSANTIX · OsantixCrypto (ECDH P-256 + AES-GCM), initE2EE, ключи диалогов
   Модуль выделен из основного скрипта без изменения логики. */
const OsantixCrypto = (() => {
    const subtle = (window.crypto && window.crypto.subtle) ? window.crypto.subtle : null;
    const supported = !!subtle;
    const enc = new TextEncoder();
    const dec = new TextDecoder();

    function buf2b64(buf) {
        const bytes = new Uint8Array(buf);
        let bin = '';
        const chunk = 0x8000;
        for (let i = 0; i < bytes.length; i += chunk) {
            bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
        }
        return btoa(bin);
    }
    function b642buf(b64) {
        const bin = atob(b64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        return bytes.buffer;
    }

    async function generateIdentityKeyPair() {
        return await subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveKey', 'deriveBits']);
    }
    async function exportPublicJwk(keyPair) { return await subtle.exportKey('jwk', keyPair.publicKey); }
    async function exportPrivateJwk(keyPair) { return await subtle.exportKey('jwk', keyPair.privateKey); }
    async function importPublicJwk(jwk) {
        return await subtle.importKey('jwk', jwk, { name: 'ECDH', namedCurve: 'P-256' }, true, []);
    }
    async function importPrivateJwk(jwk) {
        return await subtle.importKey('jwk', jwk, { name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveKey', 'deriveBits']);
    }
    async function deriveSharedKey(privateKey, peerPublicKey) {
        return await subtle.deriveKey(
            { name: 'ECDH', public: peerPublicKey },
            privateKey,
            { name: 'AES-GCM', length: 256 },
            false,
            ['encrypt', 'decrypt']
        );
    }
    async function encryptString(aesKey, plaintext) {
        const iv = window.crypto.getRandomValues(new Uint8Array(12));
        const ct = await subtle.encrypt({ name: 'AES-GCM', iv }, aesKey, enc.encode(plaintext));
        return { ciphertext: buf2b64(ct), iv: buf2b64(iv.buffer) };
    }
    async function decryptString(aesKey, ciphertextB64, ivB64) {
        const pt = await subtle.decrypt({ name: 'AES-GCM', iv: new Uint8Array(b642buf(ivB64)) }, aesKey, b642buf(ciphertextB64));
        return dec.decode(pt);
    }
    async function getDeviceKey() {
        let jwk = null;
        try { jwk = JSON.parse(localStorage.getItem('osantix_devkey') || 'null'); } catch (e) {}
        if (jwk) {
            return await subtle.importKey('jwk', jwk, { name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
        }
        const key = await subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
        try { localStorage.setItem('osantix_devkey', JSON.stringify(await subtle.exportKey('jwk', key))); } catch (e) {}
        return key;
    }
    async function fingerprint(jwk) {
        const data = enc.encode(JSON.stringify({ crv: jwk.crv, x: jwk.x, y: jwk.y }));
        const hash = await subtle.digest('SHA-256', data);
        const bytes = new Uint8Array(hash).slice(0, 8);
        return Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join(':').toUpperCase();
    }

    return {
        supported, generateIdentityKeyPair, exportPublicJwk, exportPrivateJwk,
        importPublicJwk, importPrivateJwk, deriveSharedKey, encryptString,
        decryptString, getDeviceKey, fingerprint
    };
})();

let myKeyPair = null;
let myPublicJwk = null;
const sharedKeyCache = {};
const peerKeyCache = {};
let presenceInterval = null;
let chatDocUnsub = null;
let peerDocUnsub = null;
let headerStatusBase = '';
let beforeUnloadBound = false;

async function initE2EE(uid) {
    if (!OsantixCrypto.supported) { console.warn('E2EE: WebCrypto недоступен в этом браузере'); return; }
    try {
        const deviceKey = await OsantixCrypto.getDeviceKey();
        const stored = localStorage.getItem('osantix_priv_' + uid);
        if (stored) {
            const wrapped = JSON.parse(stored);
            const privJwkStr = await OsantixCrypto.decryptString(deviceKey, wrapped.ciphertext, wrapped.iv);
            const privJwk = JSON.parse(privJwkStr);
            const pubJwkStr = localStorage.getItem('osantix_pub_' + uid);
            myPublicJwk = pubJwkStr ? JSON.parse(pubJwkStr) : null;
            const privateKey = await OsantixCrypto.importPrivateJwk(privJwk);
            const publicKey = myPublicJwk ? await OsantixCrypto.importPublicJwk(myPublicJwk) : null;
            myKeyPair = { privateKey, publicKey };
        } else {
            let restored = false;
            try {
                const uDoc = await db.collection('users').doc(uid).get();
                const d = uDoc.data() || {};
                if (d.privateKeyJwk) {
                    const privJwk = JSON.parse(d.privateKeyJwk);
                    myPublicJwk = d.publicKeyJwk ? JSON.parse(d.publicKeyJwk) : null;
                    const privateKey = await OsantixCrypto.importPrivateJwk(privJwk);
                    const publicKey = myPublicJwk ? await OsantixCrypto.importPublicJwk(myPublicJwk) : null;
                    myKeyPair = { privateKey, publicKey };
                    const wrapped = await OsantixCrypto.encryptString(deviceKey, JSON.stringify(privJwk));
                    localStorage.setItem('osantix_priv_' + uid, JSON.stringify(wrapped));
                    if (myPublicJwk) localStorage.setItem('osantix_pub_' + uid, JSON.stringify(myPublicJwk));
                    restored = true;
                    console.log('E2EE: ключ восстановлен из облачной резервной копии');
                }
            } catch (e) { console.warn('E2EE: восстановление ключа не удалось', e); }
            if (!restored) {
                const kp = await OsantixCrypto.generateIdentityKeyPair();
                myKeyPair = kp;
                myPublicJwk = await OsantixCrypto.exportPublicJwk(kp);
                const privJwk = await OsantixCrypto.exportPrivateJwk(kp);
                const wrapped = await OsantixCrypto.encryptString(deviceKey, JSON.stringify(privJwk));
                localStorage.setItem('osantix_priv_' + uid, JSON.stringify(wrapped));
                localStorage.setItem('osantix_pub_' + uid, JSON.stringify(myPublicJwk));
                try { await db.collection('users').doc(uid).set({ privateKeyJwk: JSON.stringify(privJwk) }, { merge: true }); } catch (e) {}
            }
        }
        try {
            await db.collection('users').doc(uid).set({ publicKeyJwk: JSON.stringify(myPublicJwk) }, { merge: true });
        } catch (e) { console.warn('E2EE: не удалось опубликовать публичный ключ', e); }
        try {
            const __chk = await db.collection('users').doc(uid).get();
            const __cd = __chk.data() || {};
            if (!__cd.privateKeyJwk && myKeyPair && myKeyPair.privateKey) {
                const __pj = await OsantixCrypto.exportPrivateJwk(myKeyPair);
                await db.collection('users').doc(uid).set({ privateKeyJwk: JSON.stringify(__pj) }, { merge: true });
                console.log('E2EE: создана облачная резервная копия ключа');
            }
        } catch (e) { console.warn('E2EE: резервная копия ключа не удалась', e); }
    } catch (e) {
        console.warn('E2EE init error:', e);
    } finally {
        if (myKeyPair) markE2EEReady();
    }
}

let __e2eeReadyResolve;
let e2eeReady = new Promise(r => { __e2eeReadyResolve = r; });
function markE2EEReady() { try { __e2eeReadyResolve(); } catch (e) {} }
function resetE2EEWait() { e2eeReady = new Promise(r => { __e2eeReadyResolve = r; }); }

async function getConversationKey(peerUid, waitMs) {
    if (!OsantixCrypto.supported) return null;
    if (!myKeyPair && waitMs !== 0) {
        // Гонка при старте: чат может открыться раньше, чем E2EE-ключи готовы.
        // Ждём их, чтобы не отправить сообщение открытым текстом.
        await Promise.race([e2eeReady, new Promise(r => setTimeout(r, waitMs || 8000))]);
        if (!myKeyPair) return null;
    }
    if (!myKeyPair) return null;
    if (sharedKeyCache[peerUid]) return sharedKeyCache[peerUid];
    try {
        let peerJwk = peerKeyCache[peerUid];
        if (!peerJwk) {
            const uDoc = await db.collection('users').doc(peerUid).get();
            const raw = uDoc.data() && uDoc.data().publicKeyJwk;
            if (!raw) return null;
            peerJwk = JSON.parse(raw);
            peerKeyCache[peerUid] = peerJwk;
        }
        const peerPub = await OsantixCrypto.importPublicJwk(peerJwk);
        const aesKey = await OsantixCrypto.deriveSharedKey(myKeyPair.privateKey, peerPub);
        sharedKeyCache[peerUid] = aesKey;
        return aesKey;
    } catch (e) {
        console.warn('getConversationKey error:', e);
        return null;
    }
}

// Шифрование превью последнего сообщения в списке чатов (в Firestore уходит только шифротекст)
window.__osxPrevMarker = 'enc1:';
window.__osxEncodePreview = async function(key, text) {
    try {
        if (!key || !text) return text;
        const e = await OsantixCrypto.encryptString(key, String(text));
        return window.__osxPrevMarker + JSON.stringify({ c: e.ciphertext, i: e.iv });
    } catch (err) { return text; }
};
window.__osxDecodePreview = async function(key, val) {
    try {
        if (!key || typeof val !== 'string' || val.indexOf(window.__osxPrevMarker) !== 0) return val;
        const o = JSON.parse(val.slice(window.__osxPrevMarker.length));
        return await OsantixCrypto.decryptString(key, o.c, o.i);
    } catch (err) { return 'Сообщение'; }
};


function updateEncIndicator(enc) {
    const el = document.getElementById('encBadge');
    if (!el) return;
    if (!OsantixCrypto.supported) { el.textContent = '⚠️ нет шифрования'; el.style.color = 'var(--red)'; return; }
    el.textContent = enc ? '' : 'Нет ключа собеседника';
    el.style.color = enc ? 'var(--green)' : 'var(--yellow)';
}
