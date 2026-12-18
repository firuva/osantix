/* OSANTIX · Состояние, DOM-ссылки, голосовые, toast, загрузка, форматирование, presence-хелперы, вкладки
   Модуль выделен из основного скрипта без изменения логики. */
let currentUser = null;
let currentUserData = null;
let currentChatWith = null;
let messagesUnsubscribe = null;
let chatsUnsubscribe = null;
let isSidebarOpen = false;
let pendingFile = null;
let chatMessagesListener = null;

let isRecording = false;
let mediaRecorder = null;
let audioChunks = [];
let recordedBlob = null;
let seconds = 0;
let timerInterval = null;

const btnRecord = document.getElementById('btnRecord');
const txtTimer = document.getElementById('txtTimer');
const txtStatus = document.getElementById('txtStatus');
const btnCancel = document.getElementById('btnCancel');
const btnSend = document.getElementById('btnSend');
const voiceUI = document.getElementById('voiceUI');

function updateTimerDisplay() {
    const m = String(Math.floor(seconds / 60)).padStart(2, '0');
    const s = String(Math.floor(seconds % 60)).padStart(2, '0');
    txtTimer.textContent = `${m}:${s}`;
}

if (btnRecord) {
    var recDot = document.getElementById('recDot');
    var recWave = document.getElementById('recWave');
    var noteWrap = document.getElementById('notePreviewWrap');
    var noteVideo = document.getElementById('notePreviewVideo');
    var noteStream = null;

    // Мини-волна во время записи голосового: столбики растут от уровня микрофона.
    var waveBars = [];
    if (recWave) { for (var wi = 0; wi < 24; wi++) { var wb = document.createElement('i'); recWave.appendChild(wb); waveBars.push(wb); } }
    var audioCtx = null, analyser = null, rafId = null;

    function startWave(stream) {
        try {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            analyser = audioCtx.createAnalyser();
            analyser.fftSize = 64;
            audioCtx.createMediaStreamSource(stream).connect(analyser);
            var data = new Uint8Array(analyser.frequencyBinCount);
            var draw = function () {
                analyser.getByteFrequencyData(data);
                for (var i = 0; i < waveBars.length; i++) {
                    var v = data[i % data.length] / 255;
                    waveBars[i].style.height = (4 + Math.round(v * 18)) + 'px';
                }
                rafId = requestAnimationFrame(draw);
            };
            draw();
        } catch (e) { /* волна не критична */ }
    }
    function stopWave() {
        if (rafId) cancelAnimationFrame(rafId);
        rafId = null;
        if (audioCtx) { try { audioCtx.close(); } catch (e) {} audioCtx = null; }
        waveBars.forEach(function (b) { b.style.height = '4px'; });
    }

    function startRecord(kind) {
        if (isRecording) return;
        txtStatus.textContent = kind === 'note' ? '⏳ Запрос камеры...' : '⏳ Запрос микрофона...';
        voiceUI.style.display = 'flex';
        var constraints = kind === 'note'
            ? { video: { width: 480, height: 480, facingMode: 'user' }, audio: true }
            : { audio: true };
        navigator.mediaDevices.getUserMedia(constraints).then(function (stream) {
            mediaRecorder = new MediaRecorder(stream);
            audioChunks = [];
            isRecording = true;
            window.__recKind = kind;
            seconds = 0;
            updateTimerDisplay();
            recDot.className = 'osx-rec-dot' + (kind === 'note' ? ' note' : '');
            recDot.style.display = 'inline-block';
            if (kind === 'note') {
                noteStream = stream;
                noteVideo.srcObject = stream;
                noteVideo.play().catch(function () {});
                noteWrap.style.display = 'block';
                txtStatus.textContent = '🔴 Записываю видеокружок…';
            } else {
                txtStatus.textContent = '🔴 Записываю голосовое…';
                startWave(stream);
            }
            btnRecord.classList.add('recording');
            mediaRecorder.ondataavailable = (e) => { if (e.data.size > 0) audioChunks.push(e.data); };
            mediaRecorder.onstop = () => {
                if (audioChunks.length > 0) {
                    recordedBlob = new Blob(audioChunks, { type: kind === 'note' ? 'video/webm' : 'audio/webm' });
                    btnSend.style.display = 'flex';
                    txtStatus.textContent = '✅ Готово к отправке';
                } else {
                    txtStatus.textContent = '❌ Пустая запись';
                }
                isRecording = false;
                btnRecord.classList.remove('recording');
                btnRecord.innerHTML = '<i class="fas fa-circle"></i>';
                recDot.style.display = 'none';
                stopWave();
                try {
                    if (currentUser && currentChatWith && currentChatWith !== currentUser.uid) {
                        var __cid2 = [currentUser.uid, currentChatWith].sort().join('_');
                        db.collection('chats').doc(__cid2).set({ ['rec_' + currentUser.uid]: null, ['recAt_' + currentUser.uid]: 0 }, { merge: true }).catch(function () {});
                    }
                } catch (e) {}
                if (noteStream) { noteStream.getTracks().forEach(function (t) { t.stop(); }); noteStream = null; }
                noteVideo.srcObject = null;
                noteWrap.style.display = 'none';
                if (timerInterval) clearInterval(timerInterval);
            };
            mediaRecorder.start(100);
            // Собеседник видит «записывает голосовое/видеокружок» через документ чата.
            try {
                if (currentUser && currentChatWith && currentChatWith !== currentUser.uid) {
                    var __cid = [currentUser.uid, currentChatWith].sort().join('_');
                    db.collection('chats').doc(__cid).set({ ['rec_' + currentUser.uid]: kind, ['recAt_' + currentUser.uid]: Date.now() }, { merge: true }).catch(function () {});
                }
            } catch (e) {}
            btnRecord.innerHTML = '<i class="fas fa-stop"></i>';
            btnSend.style.display = 'none';
            timerInterval = setInterval(() => {
                if (isRecording) { seconds++; updateTimerDisplay(); }
            }, 1000);
        }).catch(function (e) {
            txtStatus.textContent = '❌ ' + (e.name === 'NotAllowedError' ? 'Нет доступа к микрофону/камере' : e.message);
            showToast('❌ ' + (e.name === 'NotAllowedError' ? 'Разрешите доступ к микрофону/камере' : e.message));
            voiceUI.style.display = 'none';
        });
    }

    btnRecord.addEventListener('click', async () => {
        if (!isRecording) {
            startRecord(window.__recKind === 'note' ? 'note' : 'voice');
        } else {
            if (mediaRecorder && mediaRecorder.state !== 'inactive') mediaRecorder.stop();
            btnRecord.innerHTML = '<i class="fas fa-circle"></i>';
            btnRecord.classList.remove('recording');
            txtStatus.textContent = '⏹️ Остановлено';
            if (timerInterval) clearInterval(timerInterval);
        }
    });
    // Кнопка 🎤 в поле ввода открывает запись голосового (раньше ни к чему не была привязана).
    var audioBtnEl = document.getElementById('audioBtn');
    if (audioBtnEl) audioBtnEl.addEventListener('click', function () { window.__recKind = 'voice'; startRecord('voice'); });
    var videoNoteBtnEl = document.getElementById('videoNoteBtn');
    if (videoNoteBtnEl) videoNoteBtnEl.addEventListener('click', function () { window.__recKind = 'note'; startRecord('note'); });
    window.__startRecord = startRecord;
}

if (btnCancel) {
    btnCancel.addEventListener('click', () => {
        if (mediaRecorder && mediaRecorder.state !== 'inactive') {
            mediaRecorder.stop();
            if (mediaRecorder.stream) {
                mediaRecorder.stream.getTracks().forEach(track => track.stop());
            }
        }
        audioChunks = [];
        recordedBlob = null;
        seconds = 0;
        updateTimerDisplay();
        btnRecord.innerHTML = '<i class="fas fa-circle"></i>';
        btnRecord.classList.remove('recording');
        btnSend.style.display = 'none';
        txtStatus.textContent = '❌ Отменено';
        voiceUI.style.display = 'none';
        var __nr = document.getElementById('notePreviewWrap'); if (__nr) __nr.style.display = 'none';
        var __rd = document.getElementById('recDot'); if (__rd) __rd.style.display = 'none';
        if (timerInterval) clearInterval(timerInterval);
        console.log('❌ Отменено');
    });
}

if (btnSend) {
    btnSend.addEventListener('click', () => {
        if (recordedBlob) {
            const __isNote = window.__recKind === 'note';
            const file = new File([recordedBlob], __isNote ? 'note.webm' : 'voice.webm', { type: __isNote ? 'video/webm' : 'audio/webm' });
            pendingFile = file;
            const fileNameEl = document.getElementById('fileName');
            const filePreviewEl = document.getElementById('filePreview');
            if (fileNameEl) fileNameEl.textContent = __isNote ? '📹 Видеокружок' : '🎤 Голосовое';
            if (filePreviewEl) filePreviewEl.classList.add('show');
            voiceUI.style.display = 'none';
            recordedBlob = null;
            btnSend.style.display = 'none';
            txtStatus.textContent = '📤 Отправлено';
            showToast(__isNote ? '📹 Видеокружок готов к отправке!' : '🎤 Голосовое готово к отправке!', true);
            setTimeout(() => {
                if (currentChatWith) {
                    sendMessage();
                }
            }, 300);
        }
    });
}

const sidebar = document.getElementById('sidebar');
const sidebarToggle = document.getElementById('sidebarToggle');
const authScreen = document.getElementById('authScreen');
const authLoading = document.getElementById('authLoading');
const authError = document.getElementById('authError');
const messengerUI = document.getElementById('messengerUI');
const chatArea = document.getElementById('chatArea');
const chatsList = document.getElementById('chatsList');
const friendsList = document.getElementById('friendsList');
const requestsList = document.getElementById('requestsList');
const searchInput = document.getElementById('searchUsersInput');
const searchResults = document.getElementById('searchResults');
const messagesContainer = document.getElementById('messagesContainer');
const messageInput = document.getElementById('messageInput');
const sendBtn = document.getElementById('sendBtn');
const closeChatBtn = document.getElementById('closeChatBtn');
const emptyChatPlaceholder = document.getElementById('emptyChatPlaceholder');
const fileBtn = document.getElementById('fileBtn');
const audioBtn = document.getElementById('audioBtn');
const filePreview = document.getElementById('filePreview');
const fileName = document.getElementById('fileName');
const fileRemove = document.getElementById('fileRemove');

if (fileBtn) {
    fileBtn.addEventListener('click', () => {
        const input = document.createElement('input');
        input.type = 'file';
        input.onchange = (e) => {
            const file = e.target.files[0];
            if (file) {
                pendingFile = file;
                fileName.textContent = file.name;
                filePreview.classList.add('show');
                showToast(`📎 ${file.name}`, true);
            }
        };
        input.click();
    });
}
(function(){
    var dropZone = document.getElementById('chatArea');
    if(!dropZone) return;
    var overlay = document.createElement('div');
    overlay.id = 'osxDropOverlay';
    overlay.innerHTML = '<div class="osx-drop-inner"><i class="fas fa-cloud-arrow-up"></i><div>Отпустите файл, чтобы прикрепить</div></div>';
    dropZone.appendChild(overlay);
    var depth = 0;
    function isFiles(e){ return e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types||[], 'Files') > -1; }
    dropZone.addEventListener('dragenter', function(e){ if(isFiles(e)){ e.preventDefault(); depth++; overlay.classList.add('show'); } });
    dropZone.addEventListener('dragover', function(e){ if(isFiles(e)) e.preventDefault(); });
    dropZone.addEventListener('dragleave', function(e){ depth--; if(depth<=0){ depth=0; overlay.classList.remove('show'); } });
    dropZone.addEventListener('drop', function(e){
        e.preventDefault(); depth=0; overlay.classList.remove('show');
        if(!currentChatWith && !(window.currentMode==='group' && window.currentGroupId)){ showToast('Сначала откройте чат'); return; }
        var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
        if(!f) return;
        pendingFile = f;
        if(fileName) fileName.textContent = f.name || 'файл';
        if(filePreview) filePreview.classList.add('show');
        showToast('📎 ' + (f.name||'файл'), true);
    });
})();

if (messageInput) {
    messageInput.addEventListener('paste', function (e) {
        var cd = e.clipboardData || window.clipboardData;
        if (!cd || !cd.items) return;
        for (var i = 0; i < cd.items.length; i++) {
            var it = cd.items[i];
            if (it.kind === 'file' && it.type && it.type.indexOf('image') === 0) {
                var file = it.getAsFile();
                if (file) {
                    e.preventDefault();
                    pendingFile = file;
                    if (fileName) fileName.textContent = file.name || 'изображение.png';
                    if (filePreview) filePreview.classList.add('show');
                    if (window.showToast) showToast('🖼️ Изображение из буфера готово к отправке', true);
                }
                break;
            }
        }
    });
}

if (fileRemove) {
    fileRemove.addEventListener('click', () => {
        pendingFile = null;
        filePreview.classList.remove('show');
        if (voiceUI) voiceUI.style.display = 'none';
        if (btnSend) btnSend.style.display = 'none';
        if (txtStatus) txtStatus.textContent = 'Нажмите для записи';
        audioChunks = [];
        recordedBlob = null;
        seconds = 0;
        if (timerInterval) clearInterval(timerInterval);
        if (btnRecord) {
            btnRecord.innerHTML = '<i class="fas fa-circle"></i>';
            btnRecord.classList.remove('recording');
        }
        updateTimerDisplay();
    });
}

function showToast(msg, ok = false) {
    let t = document.createElement('div');
    t.className = `toast ${ok ? 'success' : ''}`;
    t.innerText = msg;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 3000);
}

let loadingCompleted = false;
const progressBar = document.getElementById('progressBar');
const loadingStatus = document.getElementById('loadingStatus');
const loadingScreen = document.getElementById('loadingScreen');
const appContainer = document.getElementById('appContainer');

function updateProgress(v, s) { if(progressBar) progressBar.style.width = v+'%'; if(loadingStatus) loadingStatus.innerText = s; }
function hideLoadingScreen() { if (loadingCompleted) return; loadingCompleted = true; updateProgress(100, 'Готово!'); setTimeout(() => { loadingScreen.classList.add('fade-out'); setTimeout(() => { loadingScreen.style.display = 'none'; appContainer.style.display = 'flex'; }, 500); }, 300); }

function osxFixText(s){ if(s==null) return ''; s=String(s); if(s.indexOf('\uFFFD')<0) return s; s=s.replace(/За\uFFFD+ифрованное/g,'Зашифрованное'); s=s.replace(/\uFFFD+/g,''); return s; }
function escapeHtml(s) { if (s === null || s === undefined) return ''; s = osxFixText(s); return String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m])); }
function escapeAttr(s) { return escapeHtml(s); }
function sanitizeUrl(u) { if (!u) return ''; const s = String(u).trim(); if (/^javascript:/i.test(s) || /^vbscript:/i.test(s) || /^data:(?:text\/html|application\/xhtml|image\/svg)/i.test(s)) return ''; return /^(https?:|blob:|data:)/i.test(s) ? s : ''; }
function formatTime(d) { if (!d) return ''; var h=d.getHours(), m=('0'+d.getMinutes()).slice(-2); return ('0'+h).slice(-2)+':'+m; }
function formatDate(d) { if (!d) return ''; return d.toLocaleDateString() + ' ' + formatTime(d); }
function dayLabel(d) {
    if (!d) return '';
    var now = new Date();
    var sameDay = function (a, b) { return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); };
    if (sameDay(d, now)) return 'Сегодня';
    var y = new Date(now); y.setDate(now.getDate() - 1);
    if (sameDay(d, y)) return 'Вчера';
    return d.toLocaleDateString();
}
function linkify(escaped) {
    if (!escaped) return escaped;
    return escaped.replace(/(https?:\/\/[^\s<]+)/g, function (u) {
        var clean = u.replace(/[.,!?;:)\]]+$/, '');
        var tail = u.slice(clean.length);
        var safe = (typeof sanitizeUrl === 'function') ? sanitizeUrl(clean) : clean;
        if (!safe) return u;
        return '<a href="' + safe + '" target="_blank" rel="noopener noreferrer">' + clean + '</a>' + tail;
    });
}
window.linkify = linkify;

function formatMessageText(raw) {
    if (!raw) return '';
    var big = false;
    try { var rt = raw.trim(); big = rt.length > 0 && /^(?:\s*\p{Extended_Pictographic}[\uFE0F\u200D]*\s*){1,3}$/u.test(rt); } catch (e) { big = false; }
    var s = escapeHtml(raw);
    s = s.replace(/(^|\s):\)(?=\s|$)/g,'$1🙂').replace(/(^|\s):\((?=\s|$)/g,'$1🙁').replace(/(^|\s):D(?=\s|$)/g,'$1😄').replace(/(^|\s);\)(?=\s|$)/g,'$1😉').replace(/(^|\s):P(?=\s|$)/gi,'$1😛').replace(/(^|\s)&lt;3(?=\s|$)/g,'$1❤️').replace(/(^|\s):[oO](?=\s|$)/g,'$1😮').replace(/(^|\s)[xX]D(?=\s|$)/g,'$1😆').replace(/(^|\s):3(?=\s|$)/g,'$1😺').replace(/(^|\s):\|(?=\s|$)/g,'$1😐').replace(/(^|\s):\*(?=\s|$)/g,'$1😘').replace(/(^|\s)B\)(?=\s|$)/g,'$1😎');
    s = s.replace(/`([^`\n]+)`/g, '<code>$1</code>');
    s = s.replace(/\|\|([^\n]+?)\|\|/g, '<span class="osx-spoiler">$1</span>');
    s = s.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/__([^_\n]+)__/g, '<u>$1</u>');
    s = s.replace(/~~([^~\n]+)~~/g, '<del>$1</del>');
    s = s.replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s).,!?:;]|$)/g, '$1<em>$2</em>');
    s = s.replace(/(^|[\s(])@([A-Za-z0-9_\.]{2,32})/g, '$1<span class="osx-mention">@$2</span>');
    s = s.replace(/(^|[\s(])#([A-Za-z0-9_\u0400-\u04FF]{2,30})/g, '$1<span class="osx-hashtag">#$2</span>');
    var out = linkify(s);
    return big ? '<span class="osx-bigemoji">' + out + '</span>' : out;
}
window.formatMessageText = formatMessageText;
function isUserOnline(u) {
    if (!u) return false;
    // Живой статус из Realtime Database важнее: он гасится мгновенно и без квоты.
    try {
        var uid = u.uid || u.pid;
        if (uid && window.__osxPresence) {
            var p = window.__osxPresence.get(uid);
            if (p) return window.__osxPresence.isOnline(p);
        }
    } catch (e) { /* fallback ниже */ }
    if (u.online === false) return false;
    var ls = (u.lastSeen && u.lastSeen.toDate) ? u.lastSeen.toDate().getTime() : (u.lastSeen ? new Date(u.lastSeen).getTime() : 0);
    if (!ls) return !!u.online;
    // «В сети» живёт 2 минуты с последнего визита: статус обновляется каждые 35 с,
    // а при закрытии без события (краш, потеря сети) флаг online остаётся true навсегда.
    return (Date.now() - ls) < 120000;
}
window.isUserOnline = isUserOnline;

// ===== Онлайн-статус и устройство (ПК/телефон) =====
function osxDetectDevice(){
    try{ if(navigator.userAgentData && typeof navigator.userAgentData.mobile==='boolean') return navigator.userAgentData.mobile?'phone':'pc'; }catch(e){}
    try{ return (/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent)||Math.min(screen.width,screen.height)<600)?'phone':'pc'; }catch(e){ return 'pc'; }
}
function osxShowDevice(){ try{ return localStorage.getItem('osantix_show_device')!=='0'; }catch(e){ return true; } }
function osxPresenceFields(){
    return { online:true, lastSeen:new Date(), device:osxDetectDevice(), showDevice:osxShowDevice() };
}
function osxLastSeenText(v){
    try{
        if(!v) return 'не в сети';
        var d=(v&&v.toDate)?v.toDate():new Date(v);
        var now=new Date();
        var hm=('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2);
        var day=(now-d)/864e5;
        if(d.toDateString()===now.toDateString()) return 'был(а) в '+hm;
        if(day<2) return 'был(а) вчера в '+hm;
        if(day<7){ var wd=['вс','пн','вт','ср','чт','пт','сб'][d.getDay()]; return 'был(а) в '+wd+' в '+hm; }
        return 'был(а) '+('0'+d.getDate()).slice(-2)+'.'+('0'+(d.getMonth()+1)).slice(-2);
    }catch(e){ return 'не в сети'; }
}
function osxDevBadge(u){
    try{
        if(!u) return '';
        var __on = (typeof isUserOnline==='function') ? isUserOnline(u) : !!u.online;
        if(!__on) return '';
        var dev=(u.showDevice===false)?null:(u.device||null);
        if(dev==='phone') return '<span class="osx-dev-badge" title="В сети с телефона">📱</span>';
        if(dev==='pc') return '<span class="osx-dev-badge" title="В сети с компьютера">💻</span>';
        return '<span class="osx-dev-badge osx-dev-dot" title="В сети"></span>';
    }catch(e){ return ''; }
}
window.osxDetectDevice=osxDetectDevice; window.osxShowDevice=osxShowDevice;
window.osxPresenceFields=osxPresenceFields; window.osxLastSeenText=osxLastSeenText; window.osxDevBadge=osxDevBadge;
function timeAgo(d) {
    if (!d) return 'неизвестно';
    const seconds = Math.floor((Date.now() - d.getTime()) / 1000);
    if (seconds < 60) return 'только что';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return minutes + ' мин. назад';
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return hours + ' ч. назад';
    const days = Math.floor(hours / 24);
    return days + ' дн. назад';
}

sidebarToggle.addEventListener('click', function() {
    isSidebarOpen = !isSidebarOpen;
    sidebar.classList.toggle('open', isSidebarOpen);
    this.innerHTML = isSidebarOpen ? '<i class="fas fa-times"></i>' : '<i class="fas fa-bars"></i>';
});

document.addEventListener('click', function(e) {
    if (window.innerWidth <= 768 && isSidebarOpen) {
        if (!sidebar.contains(e.target) && e.target !== sidebarToggle && !sidebarToggle.contains(e.target)) {
            isSidebarOpen = false;
            sidebar.classList.remove('open');
            sidebarToggle.innerHTML = '<i class="fas fa-bars"></i>';
        }
    }
});

window.osxBackToChats = function() {
    var b = document.querySelector('#mainTabs .tab-btn[data-tab="chats"]');
    if (b) { b.click(); }
};
window.openFriendsPanel = function() {
    document.querySelectorAll('#mainTabs .tab-btn').forEach(b => b.classList.remove('active'));
    document.getElementById('chatsTab').style.display = 'none';
    document.getElementById('friendsTab').style.display = 'block';
    var fb = document.getElementById('osxFriendsIconBtn'); if (fb) fb.classList.add('active');
    loadFriends(); loadFriendRequests();
    if (window.innerWidth <= 768) { isSidebarOpen = false; sidebar.classList.remove('open'); sidebarToggle.innerHTML = '<i class="fas fa-bars"></i>'; }
};
document.querySelectorAll('#mainTabs .tab-btn').forEach(btn => {
    btn.addEventListener('click', function() {
        document.querySelectorAll('#mainTabs .tab-btn').forEach(b => b.classList.remove('active'));
        var __fb = document.getElementById('osxFriendsIconBtn'); if (__fb) __fb.classList.remove('active');
        this.classList.add('active');
        const tab = this.dataset.tab;
        
        document.getElementById('chatsTab').style.display = tab === 'chats' ? 'block' : 'none';
        document.getElementById('friendsTab').style.display = tab === 'friends' ? 'block' : 'none';

        if (tab === 'friends') { loadFriends(); loadFriendRequests(); }

        if (window.innerWidth <= 768) {
            isSidebarOpen = false;
            sidebar.classList.remove('open');
            sidebarToggle.innerHTML = '<i class="fas fa-bars"></i>';
        }
    });
});

/* ===== Голосовые и видеокружки: общий вид сообщения ===== */
window.__voiceHtml = function (src) {
    // Волна детерминированная: одинаковый вид при каждой перерисовке сообщения.
    var seed = 0;
    for (var k = 0; k < src.length && k < 90; k++) seed = (seed * 31 + src.charCodeAt(k)) % 100000;
    var bars = '';
    for (var i = 0; i < 32; i++) {
        seed = (seed * 9301 + 49297) % 233280;
        var h = 6 + Math.round((seed / 233280) * 16);
        bars += '<i style="height:' + h + 'px"></i>';
    }
    return '<div class="osx-voice" data-src="' + escapeAttr(src) + '">' +
        '<button type="button" class="osx-voice-play" onclick="window.__playVoice(this)" aria-label="\u041f\u0440\u043e\u0438\u0433\u0440\u0430\u0442\u044c">\u25b6</button>' +
        '<div class="osx-voice-wave">' + bars + '</div>' +
        '<span class="osx-voice-dur">…</span>' +
        '</div>';
};
window.__playVoice = function (btn) {
    var box = btn.closest('.osx-voice'); if (!box) return;
    var src = box.getAttribute('data-src');
    if (!box._audio) box._audio = new Audio(src);
    var a = box._audio, bars = box.querySelectorAll('.osx-voice-wave i');
    if (!a.paused) { a.pause(); btn.textContent = '\u25b6'; return; }
    a.play().then(function () { btn.textContent = '\u275a\u275a'; }).catch(function () { if (window.showToast) showToast('\u274c \u041d\u0435 \u0443\u0434\u0430\u043b\u043e\u0441\u044c \u0432\u043e\u0441\u043f\u0440\u043e\u0438\u0437\u0432\u0435\u0441\u0442\u0438'); });
    var tick = function () {
        var p = a.duration ? a.currentTime / a.duration : 0;
        var upTo = Math.round(p * bars.length);
        for (var i = 0; i < bars.length; i++) bars[i].classList.toggle('on', i < upTo);
        var d = box.querySelector('.osx-voice-dur');
        if (d && a.duration) d.textContent = Math.floor(a.currentTime) + ':' + ('0' + Math.floor(a.currentTime % 60)).slice(-2);
        if (!a.paused) requestAnimationFrame(tick); else btn.textContent = '\u25b6';
    };
    a.onended = function () { for (var i = 0; i < bars.length; i++) bars[i].classList.remove('on'); btn.textContent = '\u25b6'; };
    a.onloadedmetadata = function () { var d = box.querySelector('.osx-voice-dur'); if (d) d.textContent = Math.floor(a.duration) + ':' + ('0' + Math.floor(a.duration % 60)).slice(-2); };
    requestAnimationFrame(tick);
};
window.__playVNote = function (box) {
    var v = box.querySelector('video'); if (!v) return;
    if (v.paused) { v.muted = false; v.play().catch(function () { v.muted = true; v.play().catch(function () {}); }); box.classList.add('playing'); }
    else { v.pause(); box.classList.remove('playing'); }
};
