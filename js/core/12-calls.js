/* OSANTIX · WebRTC-звонки: сигналинг, медиа, устройство, PTT/VAD, качество, кнопки
   Модуль выделен из основного скрипта без изменения логики. */
var RTCPeerConnection = window.RTCPeerConnection || window.webkitRTCPeerConnection || window.mozRTCPeerConnection || null;
var RTCSessionDescription = window.RTCSessionDescription || window.webkitRTCSessionDescription || window.mozRTCSessionDescription;
var RTCIceCandidate = window.RTCIceCandidate || window.webkitRTCIceCandidate || window.mozRTCIceCandidate;
const RTC_DEFAULT_ICE = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: ['turn:openrelay.metered.ca:443','turn:openrelay.metered.ca:443?transport=tcp'], username: 'openrelayproject', credential: 'openrelayproject' }
];
const OSX_QPROFILES = {
    auto: { label: 'Авто', w: 0, h: 0, fps: 0 },
    '360p': { label: '360p', w: 640, h: 360, fps: 24 },
    '480p': { label: '480p', w: 854, h: 480, fps: 30 },
    '720p': { label: '720p HD', w: 1280, h: 720, fps: 30 },
    '1080p': { label: '1080p Full HD', w: 1920, h: 1080, fps: 30 }
};
function osxGetQuality(){ try { return localStorage.getItem('osantix_quality') || 'auto'; } catch(e){ return 'auto'; } }
function osxSetQuality(q){ try { localStorage.setItem('osantix_quality', q); } catch(e){} osxApplyQualityLive(); }
window.osxGetQuality = osxGetQuality; window.osxSetQuality = osxSetQuality;
function osxVideoConstraints(){ var q=osxGetQuality(); var pf=OSX_QPROFILES[q]; if(!pf||q==='auto'||!pf.w) return true; return { width:{ideal:pf.w}, height:{ideal:pf.h}, frameRate:{ideal:pf.fps} }; }
function osxScreenConstraints(){ var q=osxGetQuality(); var pf=OSX_QPROFILES[q]; var v={ frameRate:{ideal:30} }; if(pf&&pf.w&&q!=='auto'){ v.width={max:pf.w}; v.height={max:pf.h}; v.frameRate={ideal:pf.fps,max:pf.fps}; } return { video:v, audio:false }; }
function osxApplyQualityLive(){ try { if(typeof pc==='undefined'||!pc) return; var c=osxVideoConstraints(); if(c===true) return; pc.getSenders().forEach(function(sn){ if(sn.track&&sn.track.kind==='video'&&sn.track.applyConstraints){ sn.track.applyConstraints(c).catch(function(){}); } }); } catch(e){} }
window.osxApplyQualityLive = osxApplyQualityLive;
function getRtcConfig() {
    let ice = RTC_DEFAULT_ICE;
    try {
        const raw = localStorage.getItem('osantix_ice');
        if (raw) { const arr = JSON.parse(raw); if (Array.isArray(arr) && arr.length) ice = arr; }
    } catch (e) {}
    return { iceServers: ice, iceCandidatePoolSize: 4 };
}
window.osxSetTurn = function(urls, username, credential) {
    try {
        const turn = { urls: urls };
        if (username) turn.username = username;
        if (credential) turn.credential = credential;
        const ice = RTC_DEFAULT_ICE.slice(0, 2).concat([turn]);
        localStorage.setItem('osantix_ice', JSON.stringify(ice));
        console.log('OSANTIX: TURN сохранён. Перезапустите звонок.', ice);
        return ice;
    } catch (e) { console.warn(e); return null; }
};
window.osxClearTurn = function() { try { localStorage.removeItem('osantix_ice'); console.log('OSANTIX: TURN сброшен к стандартному.'); } catch (e) {} };
const RTC_CONFIG = getRtcConfig();
let __callTimerIv = null, __callStartTs = 0;
let __ringCtx=null,__ringIv=null,__noAnswerTimer=null,__qualIv=null,__incomingWatch=null;
function osxGetRingVol(){ var v=0.5; try{ v=parseFloat(localStorage.getItem('osantix_ringvol')); }catch(e){} if(isNaN(v)) v=0.5; return Math.max(0,Math.min(1,v)); }
function osxSetRingVol(v){ try{ localStorage.setItem('osantix_ringvol', String(Math.max(0,Math.min(1,v)))); }catch(e){} }
function osxGetDnd(){ try{ return localStorage.getItem('osantix_dnd')==='1'; }catch(e){ return false; } }
function osxSetDnd(on){ try{ localStorage.setItem('osantix_dnd', on?'1':'0'); }catch(e){} }
window.osxGetRingVol=osxGetRingVol; window.osxSetRingVol=osxSetRingVol; window.osxGetDnd=osxGetDnd; window.osxSetDnd=osxSetDnd;
function osxRingTone(ctx,peak,freq,start,dur){ try{ var o=ctx.createOscillator(),g=ctx.createGain(); o.type='sine'; o.frequency.value=freq; o.connect(g); g.connect(ctx.destination); var t=ctx.currentTime+start; g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002,peak),t+0.04); g.gain.exponentialRampToValueAtTime(0.0001,t+dur); o.start(t); o.stop(t+dur+0.05); }catch(e){} }
window.osxPreviewRing=function(){ var rv=osxGetRingVol(); if(rv<=0) return; try{ var AC=window.AudioContext||window.webkitAudioContext; if(!AC) return; var ctx=new AC(); if(ctx.state==='suspended'){ try{ ctx.resume(); }catch(e){} } var peak=0.5*rv; osxRingTone(ctx,peak,660,0,0.32); osxRingTone(ctx,peak,523,0.38,0.32); setTimeout(function(){ try{ ctx.close(); }catch(e){} }, 1300); }catch(e){} };
function __playRing(outgoing){ try{ __stopRing(); if(!outgoing && osxGetDnd()) return; var rv=osxGetRingVol(); if(rv<=0) return; var AC=window.AudioContext||window.webkitAudioContext; if(!AC) return; __ringCtx=new AC(); var ctx=__ringCtx; if(ctx.state==='suspended'){ try{ ctx.resume(); }catch(e){} } var peak=(outgoing?0.22:0.5)*rv; function ring(){ if(!__ringCtx) return; if(outgoing){ osxRingTone(ctx,peak,440,0,0.5); } else { osxRingTone(ctx,peak,660,0,0.32); osxRingTone(ctx,peak,523,0.38,0.32); } } ring(); __ringIv=setInterval(ring, outgoing?2600:1700); }catch(e){} }
function __stopRing(){ if(__ringIv){ clearInterval(__ringIv); __ringIv=null; } if(__ringCtx){ try{ __ringCtx.close(); }catch(e){} __ringCtx=null; } }
function __startQualityMon(){ __stopQualityMon(); __qualIv=setInterval(function(){ if(!pc||!pc.getStats){ return; } pc.getStats().then(function(stats){ var rtt=null; stats.forEach(function(r){ if(r.type==='candidate-pair'&&r.state==='succeeded'&&r.currentRoundTripTime!=null) rtt=r.currentRoundTripTime; }); var el=document.getElementById('callQuality'); if(!el) return; if(rtt==null){ el.textContent='📡 …'; el.style.color='var(--text-muted)'; } else { var ms=Math.round(rtt*1000),col='var(--green)'; if(ms>300)col='var(--red)'; else if(ms>150)col='var(--yellow)'; el.textContent='📡 '+ms+' ms'; el.style.color=col; } }).catch(function(){}); },3000); }
function __stopQualityMon(){ if(__qualIv){ clearInterval(__qualIv); __qualIv=null; } var el=document.getElementById('callQuality'); if(el) el.textContent=''; }
function __startCallTimer(){ if(__callTimerIv) return; __callStartTs=Date.now(); __callTimerIv=setInterval(function(){ var el=document.getElementById('callStatus'); if(!el) return; var s=Math.floor((Date.now()-__callStartTs)/1000); var mm=('0'+Math.floor(s/60)).slice(-2); var ss=('0'+(s%60)).slice(-2); el.textContent='🟢 '+mm+':'+ss; },1000); }
function __stopCallTimer(){ if(__callTimerIv){ clearInterval(__callTimerIv); __callTimerIv=null; } }
/* Сигналинг звонков идёт через Realtime Database (модуль 20): в Firestore
   каждый ICE-кандидат был отдельной записью и быстро съедал бесплатную квоту.
   Если RTDB недоступна — прозрачно используем прежнюю коллекцию Firestore. */
function callsCol() {
    try {
        if (window.__osxCallsDb && window.__osxCallsDb.available()) return window.__osxCallsDb.collection();
    } catch (e) { /* fallback */ }
    return db.collection('calls');
}
let pc = null, localStream = null, currentCallId = null, callDocUnsub = null, candUnsub = null, incomingCallDoc = null, callListenerUnsub = null, __vTransceiver = null;
let __osxMuted = false, __osxDeafened = false, __osxPttActive = false;
let __remoteAudioCtx = null, __remoteGain = null, __remoteSrc = null, __remoteGainStream = null, __remoteAnalyser = null;
let __vadCtx = null, __vadIv = null, __vadSrc = null, __vadAnalyser = null;
function setCallStatus(s) { const el = document.getElementById('callStatus'); if (el) el.textContent = s; }
const OSX_BIND_DEFAULTS = { ptt: 'Space', mic: 'KeyM', deafen: 'KeyD', cam: 'KeyV', screen: 'KeyS', fullscreen: 'KeyF' };
function osxGetBinds(){ var b = {}; try { b = JSON.parse(localStorage.getItem('osantix_binds') || '{}'); } catch (e) { b = {}; } var out = {}; for (var k in OSX_BIND_DEFAULTS) { out[k] = b[k] || OSX_BIND_DEFAULTS[k]; } return out; }
function osxSetBind(action, code){ var b = osxGetBinds(); b[action] = code; try { localStorage.setItem('osantix_binds', JSON.stringify(b)); } catch (e) {} }
function osxResetBinds(){ try { localStorage.removeItem('osantix_binds'); } catch (e) {} }
function osxBindLabel(code){ if (!code) return '—'; var map = { 'Space':'Пробел', 'Escape':'Esc', 'Enter':'Enter', 'Tab':'Tab', 'ArrowUp':'↑', 'ArrowDown':'↓', 'ArrowLeft':'←', 'ArrowRight':'→', 'ControlLeft':'Ctrl', 'ControlRight':'Ctrl', 'ShiftLeft':'Shift', 'ShiftRight':'Shift', 'AltLeft':'Alt', 'AltRight':'Alt' }; if (map[code]) return map[code]; if (code.indexOf('Key') === 0) return code.slice(3); if (code.indexOf('Digit') === 0) return code.slice(5); if (code.indexOf('Numpad') === 0) return 'Num ' + code.slice(6); return code; }
window.osxGetBinds = osxGetBinds; window.osxSetBind = osxSetBind; window.osxResetBinds = osxResetBinds; window.osxBindLabel = osxBindLabel;
function osxPttEnabled(){ try { return localStorage.getItem('osantix_ptt') === '1'; } catch (e) { return false; } }
function osxSetPtt(on){ try { localStorage.setItem('osantix_ptt', on ? '1' : '0'); } catch (e) {} if (!on) __osxPttActive = false; osxApplyMicState(); }
window.osxPttEnabled = osxPttEnabled; window.osxSetPtt = osxSetPtt;
function osxApplyMicState(){
    var on = !__osxMuted;
    if (localStream) { var tr = localStream.getAudioTracks()[0]; if (tr) tr.enabled = on; }
    var mb = document.getElementById('toggleMicBtn'); if (mb) mb.classList.toggle('active-off', !on);
}
window.osxApplyMicState = osxApplyMicState;
function osxToggleMute(){ __osxMuted = !__osxMuted; osxApplyMicState(); showToast(__osxMuted ? '🔇 Микрофон выключен' : '🎤 Микрофон включен'); }
window.osxToggleMute = osxToggleMute;
function osxApplyDeafen(){ var b = document.getElementById('osxDeafenBtn'); if (b) b.classList.toggle('active-off', __osxDeafened); osxApplyRemoteVol(); osxApplyMicState(); }
window.osxApplyDeafen = osxApplyDeafen;
function osxToggleDeafen(){ __osxDeafened = !__osxDeafened; if (__osxDeafened) __osxMuted = true; else __osxMuted = false; osxApplyDeafen(); showToast(__osxDeafened ? '🔇 Звук и микрофон выключены' : '🔊 Звук включен'); }
window.osxToggleDeafen = osxToggleDeafen;
function osxApplyRemoteVol(){
    var rv = document.getElementById('remoteVideo');
    var v = 1; try { v = parseFloat(localStorage.getItem('osantix_rvol') || '1'); } catch (e) {} if (isNaN(v)) v = 1; v = Math.max(0, Math.min(2, v));
    if (rv) { rv.muted = !!__osxDeafened; rv.volume = Math.max(0, Math.min(1, v)); }
    try { if (__remoteGain) __remoteGain.gain.value = __osxDeafened ? 0 : v; } catch(e) {}
}
window.osxApplyRemoteVol = osxApplyRemoteVol;
function osxSetupRemoteGain(stream){
    try {
        var rv = document.getElementById('remoteVideo');
        if (rv) { rv.muted = !!__osxDeafened; try { var pp = rv.play(); if (pp && pp.catch) pp.catch(function(){}); } catch (e) {} }
        osxApplyRemoteVol();
        if (!stream || !stream.getAudioTracks || !stream.getAudioTracks().length) return;
        if (__remoteGainStream === stream && __remoteAnalyser) return;
        var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
        if (!__remoteAudioCtx) __remoteAudioCtx = new AC();
        if (__remoteAudioCtx.state === 'suspended') { __remoteAudioCtx.resume().catch(function(){}); }
        try { if (__remoteSrc) __remoteSrc.disconnect(); } catch (e) {}
        try { if (__remoteAnalyser) __remoteAnalyser.disconnect(); } catch (e) {}
        __remoteSrc = __remoteAudioCtx.createMediaStreamSource(stream);
        __remoteGain = __remoteAudioCtx.createGain();
        var gv = 1; try { gv = parseFloat(localStorage.getItem('osantix_rvol') || '1'); } catch(e) {}
        if (isNaN(gv)) gv = 1; __remoteGain.gain.value = __osxDeafened ? 0 : Math.max(0, Math.min(2, gv));
        try { __remoteAnalyser = __remoteAudioCtx.createAnalyser(); __remoteAnalyser.fftSize = 512; __remoteSrc.connect(__remoteAnalyser); } catch (e) { __remoteAnalyser = null; }
        try { __remoteSrc.connect(__remoteGain); __remoteGain.connect(__remoteAudioCtx.destination); } catch(e) {}
        __remoteGainStream = stream;
    } catch (e) { __remoteGain = null; __remoteGainStream = null; }
}
window.osxSetupRemoteGain = osxSetupRemoteGain;
function osxTeardownRemoteGain(){
    try { if (__remoteSrc) __remoteSrc.disconnect(); } catch (e) {}
    try { if (__remoteGain) __remoteGain.disconnect(); } catch (e) {}
    try { if (__remoteAnalyser) __remoteAnalyser.disconnect(); } catch (e) {}
    try { if (__remoteAudioCtx) __remoteAudioCtx.close(); } catch (e) {}
    __remoteSrc = null; __remoteGain = null; __remoteAnalyser = null; __remoteAudioCtx = null; __remoteGainStream = null;
}
window.osxTeardownRemoteGain = osxTeardownRemoteGain;
function osxStartVad(stream){
    try {
        osxStopVad();
        var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
        if (stream && stream.getAudioTracks && stream.getAudioTracks().length) {
            __vadCtx = new AC(); if (__vadCtx.state === 'suspended') __vadCtx.resume().catch(function(){});
            __vadSrc = __vadCtx.createMediaStreamSource(stream);
            __vadAnalyser = __vadCtx.createAnalyser(); __vadAnalyser.fftSize = 512; __vadSrc.connect(__vadAnalyser);
        }
        var lbuf = __vadAnalyser ? new Uint8Array(__vadAnalyser.frequencyBinCount) : null;
        __vadIv = setInterval(function(){
            if (__vadAnalyser && lbuf) {
                __vadAnalyser.getByteFrequencyData(lbuf);
                var su = 0; for (var i = 0; i < lbuf.length; i++) su += lbuf[i]; var avg = su / lbuf.length;
                var tr = localStream ? localStream.getAudioTracks()[0] : null;
                var sp = avg > 16 && tr && tr.enabled;
                var lv = document.getElementById('localVideo'); if (lv) lv.classList.toggle('osx-speaking', !!sp);
            }
            if (__remoteAnalyser) {
                var rbuf = new Uint8Array(__remoteAnalyser.frequencyBinCount);
                __remoteAnalyser.getByteFrequencyData(rbuf);
                var s2 = 0; for (var j = 0; j < rbuf.length; j++) s2 += rbuf[j]; var avg2 = s2 / rbuf.length;
                var rsp = avg2 > 16 && !__osxDeafened;
                var ov = document.getElementById('callAvatarOverlay'); if (ov) ov.classList.toggle('osx-remote-speaking', !!rsp);
                var rv = document.getElementById('remoteVideo'); if (rv) rv.classList.toggle('osx-remote-speaking', !!rsp);
            }
        }, 180);
    } catch (e) {}
}
function osxStopVad(){ if (__vadIv) { clearInterval(__vadIv); __vadIv = null; } try { if (__vadSrc) __vadSrc.disconnect(); } catch (e) {} try { if (__vadCtx) __vadCtx.close(); } catch (e) {} __vadSrc = null; __vadAnalyser = null; __vadCtx = null; var lv = document.getElementById('localVideo'); if (lv) lv.classList.remove('osx-speaking'); }
window.osxStartVad = osxStartVad; window.osxStopVad = osxStopVad;
function osxSetCallPeer(n, a){
    window.__callPeerInfo = { name: n || 'Пользователь', avatar: a || 'https://placehold.co/160x160/404249/white?text=U' };
    var im = document.getElementById('callAvatarImg'); if (im) im.src = window.__callPeerInfo.avatar;
    var nm = document.getElementById('callAvatarName'); if (nm) nm.textContent = window.__callPeerInfo.name;
}
window.osxSetCallPeer = osxSetCallPeer;
function osxUpdateCallAvatar(){
    var ov = document.getElementById('callAvatarOverlay'); if (!ov) return;
    var rv = document.getElementById('remoteVideo'); var hasVideo = false;
    try { if (rv && rv.srcObject) { var vt = rv.srcObject.getVideoTracks().filter(function(t){ return t.readyState === 'live' && !t.muted; }); hasVideo = vt.length > 0; } } catch (e) {}
    ov.style.display = hasVideo ? 'none' : 'flex';
}
window.osxUpdateCallAvatar = osxUpdateCallAvatar;
function openCallUI(type, status) {
    const c = document.getElementById('callContainer');
    const lv = document.getElementById('localVideo');
    if (lv) { lv.autoplay = true; lv.playsInline = true; lv.muted = true; }
    if (localStream && lv) { lv.srcObject = localStream; try { var lp = lv.play(); if (lp && lp.catch) lp.catch(function(){}); } catch(e){} }
    if (lv) lv.style.display = (type === 'video') ? '' : 'none';
    setCallStatus(status || 'Соединение…');
    if (c) c.classList.add('active');
    osxUpdateCallAvatar();
    try { osxApplyMicState(); osxApplyRemoteVol(); } catch (e) {}
}
function setupPeer() {
    pc.ontrack = e => { const rv = document.getElementById('remoteVideo'); if (rv) { rv.autoplay = true; rv.playsInline = true; } if (rv && e.streams[0]) { rv.srcObject = e.streams[0]; try { var rp = rv.play(); if (rp && rp.catch) rp.catch(function(){}); } catch(e){} } setCallStatus('В разговоре'); __startCallTimer(); __stopRing(); try{ if(e.track){ e.track.onmute=osxUpdateCallAvatar; e.track.onunmute=osxUpdateCallAvatar; e.track.onended=osxUpdateCallAvatar; } }catch(_){} osxUpdateCallAvatar(); if (e.streams[0]) osxSetupRemoteGain(e.streams[0]); };
    let __reconnTimer = null;
    pc.onconnectionstatechange = () => {
        if (!pc) return;
        const st = pc.connectionState;
        if (st === 'connected') { __startCallTimer(); if (__reconnTimer) { clearTimeout(__reconnTimer); __reconnTimer = null; } }
        else if (st === 'disconnected') {
            setCallStatus('Переподключение…');
            if (__reconnTimer) clearTimeout(__reconnTimer);
            __reconnTimer = setTimeout(() => { if (pc && (pc.connectionState === 'disconnected' || pc.connectionState === 'failed')) endCall(true); }, 35000);
        }
        else if (st === 'failed') {
            setCallStatus('Сбой связи, восстановление…');
            try { if (pc.restartIce) pc.restartIce(); } catch (e) {}
            if (__reconnTimer) clearTimeout(__reconnTimer);
            __reconnTimer = setTimeout(() => { if (pc && pc.connectionState !== 'connected') endCall(true); }, 30000);
        }
        else if (st === 'closed') { endCall(true); }
    };
    pc.oniceconnectionstatechange = () => { if (pc && pc.iceConnectionState === 'failed') { try { if (pc.restartIce) pc.restartIce(); } catch (e) {} try { showToast('⚠️ Плохое соединение, переподключаемся…'); } catch(e){} } };
}
async function startCall(type) {
    if (!currentChatWith) { showToast('Выберите личный чат'); return; }
    if (currentCallId) return;
    if (!RTCPeerConnection) { showToast('❌ Звонки не поддерживаются в этом браузере (нет WebRTC)'); return; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { showToast('❌ Микрофон недоступен (нужен HTTPS)'); return; }
    try { localStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: type === 'video' ? osxVideoConstraints() : false }); }
    catch (e) { showToast('❌ Нет доступа к микрофону/камере'); return; }
    const callRef = callsCol().doc();
    currentCallId = callRef.id;
    pc = new RTCPeerConnection(getRtcConfig());
    setupPeer();
    localStream.getTracks().forEach(t => pc.addTrack(t, localStream));
    try { if (type === 'video') { __vTransceiver = pc.getTransceivers().find(t => t.sender && t.sender.track && t.sender.track.kind === 'video') || null; } else { __vTransceiver = pc.addTransceiver('video', { direction: 'sendrecv' }); } } catch (e) { __vTransceiver = null; }
    osxSetCallPeer(window.__dmPeerInfo ? window.__dmPeerInfo.name : null, window.__dmPeerInfo ? window.__dmPeerInfo.avatar : null);
    openCallUI(type, 'Звоним…');
    __playRing(true);
    if(__noAnswerTimer) clearTimeout(__noAnswerTimer);
    __noAnswerTimer=setTimeout(function(){ if(currentCallId && (!pc||!pc.currentRemoteDescription)){ showToast('📵 Не отвечает'); endCall(false); } },90000);
    pc.onicecandidate = e => { if (e.candidate) callRef.collection('offerCandidates').add(e.candidate.toJSON()).catch(() => {}); };
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    await callRef.set({
        from: currentUser.uid, to: currentChatWith,
        fromName: currentUserData?.displayName || 'User',
        fromAvatar: currentUserData?.photoURL || '',
        type: type, status: 'ringing',
        offer: { type: offer.type, sdp: offer.sdp },
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    callDocUnsub = callRef.onSnapshot(s => {
        const d = s.data();
        if (!d) { endCall(true); return; }
        if (d.answer && pc && !pc.currentRemoteDescription) { pc.setRemoteDescription(new RTCSessionDescription(d.answer)).catch(() => {}); setCallStatus('Соединение установлено'); __stopRing(); if(__noAnswerTimer){clearTimeout(__noAnswerTimer);__noAnswerTimer=null;} }
        if (d.status === 'rejected') { showToast('Звонок отклонён'); endCall(true); }
        if (d.status === 'ended') endCall(true);
    });
    candUnsub = callRef.collection('answerCandidates').onSnapshot(s => {
        s.docChanges().forEach(c => { if (c.type === 'added' && pc) pc.addIceCandidate(new RTCIceCandidate(c.doc.data())).catch(() => {}); });
    });
}
async function acceptCall(callId, data) {
    const im = document.getElementById('incomingCallModal'); if (im) im.classList.remove('active'); __stopRing();
    if (!RTCPeerConnection) { showToast('❌ Звонки не поддерживаются в этом браузере (нет WebRTC)'); callsCol().doc(callId).update({ status: 'rejected' }).catch(() => {}); return; }
    try { localStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: data.type === 'video' ? osxVideoConstraints() : false }); }
    catch (e) { showToast('❌ Нет доступа к устройствам'); callsCol().doc(callId).update({ status: 'rejected' }).catch(() => {}); return; }
    currentCallId = callId;
    const callRef = callsCol().doc(callId);
    pc = new RTCPeerConnection(getRtcConfig());
    setupPeer();
    localStream.getTracks().forEach(t => pc.addTrack(t, localStream));
    try { if (data.type === 'video') { __vTransceiver = pc.getTransceivers().find(t => t.sender && t.sender.track && t.sender.track.kind === 'video') || null; } else { __vTransceiver = pc.addTransceiver('video', { direction: 'sendrecv' }); } } catch (e) { __vTransceiver = null; }
    osxSetCallPeer(data.fromName, data.fromAvatar);
    openCallUI(data.type, 'Соединение…');
    pc.onicecandidate = e => { if (e.candidate) callRef.collection('answerCandidates').add(e.candidate.toJSON()).catch(() => {}); };
    await pc.setRemoteDescription(new RTCSessionDescription(data.offer));
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    await callRef.update({ answer: { type: answer.type, sdp: answer.sdp }, status: 'accepted' });
    candUnsub = callRef.collection('offerCandidates').onSnapshot(s => {
        s.docChanges().forEach(c => { if (c.type === 'added' && pc) pc.addIceCandidate(new RTCIceCandidate(c.doc.data())).catch(() => {}); });
    });
    callDocUnsub = callRef.onSnapshot(s => { const d = s.data(); if (!d || d.status === 'ended') endCall(true); });
}
async function endCall(silent) {
    __stopCallTimer(); __stopRing(); if(__noAnswerTimer){clearTimeout(__noAnswerTimer);__noAnswerTimer=null;} if(__incomingWatch){try{__incomingWatch();}catch(e){} __incomingWatch=null;}
    try{ if(__callStartTs){ var __d=Math.floor((Date.now()-__callStartTs)/1000); if(__d>0){ var __m=('0'+Math.floor(__d/60)).slice(-2),__ss=('0'+(__d%60)).slice(-2); showToast('Звонок завершён · '+__m+':'+__ss); } __callStartTs=0; } }catch(e){}
    try { if (!silent && currentCallId) await callsCol().doc(currentCallId).update({ status: 'ended' }); } catch (e) {}
    if (callDocUnsub) { callDocUnsub(); callDocUnsub = null; }
    if (candUnsub) { candUnsub(); candUnsub = null; }
    if (pc) { try { pc.close(); } catch (e) {} pc = null; } __vTransceiver = null;
    try { if (window.__osxStopScreenShare) window.__osxStopScreenShare(); } catch (e) {}
    if (localStream) { localStream.getTracks().forEach(t => t.stop()); localStream = null; }
    const rv = document.getElementById('remoteVideo'); if (rv) rv.srcObject = null;
    const c = document.getElementById('callContainer'); if (c) c.classList.remove('active');
    __osxMuted = false; __osxDeafened = false; __osxPttActive = false; if (rv) rv.muted = false; try { osxApplyMicState(); osxTeardownRemoteGain(); } catch (e) {} if (rv) rv.classList.remove('osx-remote-speaking'); var __ov = document.getElementById('callAvatarOverlay'); if (__ov) __ov.classList.remove('osx-remote-speaking'); var __cc = document.getElementById('callContainer'); if (__cc) { __cc.classList.remove('osx-mini'); __cc.style.left=''; __cc.style.top=''; __cc.style.right=''; __cc.style.bottom=''; }
    currentCallId = null;
}
function showIncomingCall(id, data) {
    incomingCallDoc = { id: id, data: data };
    const nm = document.getElementById('incomingCallName'); if (nm) nm.textContent = data.fromName || 'Пользователь';
    const tp = document.getElementById('incomingCallType'); if (tp) tp.textContent = (data.type === 'video' ? '📹 Видеозвонок' : '📞 Аудиозвонок');
    const av = document.getElementById('incomingCallAvatar'); if (av) av.src = data.fromAvatar || 'https://placehold.co/80x80/404249/white?text=U';
    const m = document.getElementById('incomingCallModal'); if (m) m.classList.add('active');
    __playRing(false);
    if(__incomingWatch){ try{__incomingWatch();}catch(e){} }
    __incomingWatch=callsCol().doc(id).onSnapshot(function(snap){ var dd=snap.data(); if(!dd||(dd.status!=='ringing'&&dd.status!=='accepted')){ var mm=document.getElementById('incomingCallModal'); if(mm) mm.classList.remove('active'); __stopRing(); if(__incomingWatch){ __incomingWatch(); __incomingWatch=null; } incomingCallDoc=null; } });
}
function initCallListener() {
    if (!currentUser) return;
    if (callListenerUnsub) callListenerUnsub();
    callListenerUnsub = callsCol().where('to', '==', currentUser.uid).where('status', '==', 'ringing').onSnapshot(snap => {
        snap.docChanges().forEach(ch => {
            if (ch.type !== 'added') return;
            const data = ch.doc.data();
            const created = (data.createdAt && data.createdAt.toDate) ? data.createdAt.toDate().getTime() : Date.now();
            if (Date.now() - created > 60000) return;
            if (currentCallId) return;
            showIncomingCall(ch.doc.id, data);
        });
    }, err => console.warn('call listener', err));
}
(function () {
    const ab = document.getElementById('callAudioBtn');
    const vb = document.getElementById('callVideoBtn');
    if (ab) ab.addEventListener('click', () => startCall('audio'));
    if (vb) vb.addEventListener('click', () => startCall('video'));
    const hb = document.getElementById('hangupBtn'); if (hb) hb.addEventListener('click', () => endCall(false));
    const mic = document.getElementById('toggleMicBtn');
    if (mic) mic.addEventListener('click', () => { osxToggleMute(); });
    const cam = document.getElementById('toggleCamBtn');
    if (cam) cam.addEventListener('click', async () => {
        if (!pc || !localStream) return;
        let tr = localStream.getVideoTracks()[0];
        if (!tr) {
            try {
                const vs = await navigator.mediaDevices.getUserMedia({ video: osxVideoConstraints(), audio: false });
                tr = vs.getVideoTracks()[0];
                if (!tr) return;
                localStream.addTrack(tr);
                let sender = __vTransceiver ? __vTransceiver.sender : (pc.getSenders().find(x => x.track && x.track.kind === 'video') || null);
                if (!sender) { try { __vTransceiver = pc.addTransceiver('video', { direction: 'sendrecv' }); sender = __vTransceiver.sender; } catch(e){} }
                if (sender) await sender.replaceTrack(tr);
                const lv = document.getElementById('localVideo'); if (lv) { lv.srcObject = localStream; lv.style.display = ''; lv.autoplay = true; lv.playsInline = true; lv.muted = true; try { var p = lv.play(); if (p && p.catch) p.catch(function(){}); } catch(e){} }
                cam.classList.remove('active-off'); showToast('📹 Камера включена');
            } catch(e) { showToast('❌ Нет доступа к камере'); }
            return;
        }
        tr.enabled = !tr.enabled; cam.classList.toggle('active-off', !tr.enabled); showToast(tr.enabled ? '📹 Камера включена' : '📷 Камера выключена');
    });
    const acc = document.getElementById('acceptCallBtn');
    if (acc) acc.addEventListener('click', () => { if (incomingCallDoc) acceptCall(incomingCallDoc.id, incomingCallDoc.data); });
    const rej = document.getElementById('rejectCallBtn');
    if (rej) rej.addEventListener('click', () => { if (incomingCallDoc) callsCol().doc(incomingCallDoc.id).update({ status: 'rejected' }).catch(() => {}); const m = document.getElementById('incomingCallModal'); if (m) m.classList.remove('active'); __stopRing(); incomingCallDoc = null; });
    var __screenStream=null;
    window.__osxStopScreenShare=function(){ try{ if(__screenStream){ __screenStream.getTracks().forEach(function(t){ t.stop(); }); __screenStream=null; } if(ssBtn) ssBtn.classList.remove('active-on'); }catch(e){} };
    const ssBtn=document.getElementById('shareScreenBtn');
    if(ssBtn) ssBtn.addEventListener('click', async ()=>{
        if(!pc){ showToast('Сначала начните звонок'); return; }
        try{
            if(__screenStream){
                __screenStream.getTracks().forEach(t=>t.stop()); __screenStream=null;
                const sender=__vTransceiver?__vTransceiver.sender:(pc.getSenders().find(x=>x.track && x.track.kind==='video')||null);
                const camTrack=localStream?(localStream.getVideoTracks()[0]||null):null;
                if(sender) await sender.replaceTrack(camTrack);
                try{ const lv=document.getElementById('localVideo'); if(lv){ lv.srcObject=localStream; lv.style.display=(localStream&&localStream.getVideoTracks().length)?'':'none'; } }catch(e){}
                ssBtn.classList.remove('active-on'); showToast('🖥 Показ экрана выключен'); return;
            }
            if(!navigator.mediaDevices||!navigator.mediaDevices.getDisplayMedia){ showToast('Показ экрана не поддерживается'); return; }
            __screenStream=await navigator.mediaDevices.getDisplayMedia(osxScreenConstraints());
            const screenTrack=__screenStream.getVideoTracks()[0];
            if(!screenTrack){ showToast('Не удалось получить экран'); __screenStream=null; return; }
            let sender=__vTransceiver?__vTransceiver.sender:(pc.getSenders().find(x=>x.track && x.track.kind==='video')||null);
            if(!sender){ try { __vTransceiver = pc.addTransceiver('video', { direction:'sendrecv' }); sender = __vTransceiver.sender; } catch(e){} }
            if(sender) await sender.replaceTrack(screenTrack); else pc.addTrack(screenTrack, __screenStream);
            try{ const lv=document.getElementById('localVideo'); if(lv){ lv.autoplay=true; lv.playsInline=true; lv.muted=true; lv.srcObject=__screenStream; lv.style.display=''; var sp=lv.play(); if(sp&&sp.catch)sp.catch(function(){}); } }catch(e){}
            ssBtn.classList.add('active-on'); showToast('🖥 Показ экрана включён');
            screenTrack.onended=()=>{ if(__screenStream) ssBtn.click(); };
        }catch(e){ showToast('Не удалось начать показ экрана'); }
    });



    const fsBtn=document.getElementById('fsCallBtn');
    if(fsBtn) fsBtn.addEventListener('click', ()=>{ const c=document.getElementById('callContainer'); if(!c) return; try{ if(!document.fullscreenElement){ (c.requestFullscreen||c.webkitRequestFullscreen||function(){}).call(c); } else { (document.exitFullscreen||document.webkitExitFullscreen||function(){}).call(document); } }catch(e){} });
    (function(){
        setInterval(function(){ try{ if(typeof osxUpdateCallAvatar==='function'){ var c=document.getElementById('callContainer'); if(c&&c.classList.contains('active')) osxUpdateCallAvatar(); } }catch(e){} }, 2000);
        function inField(t){ return t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'||t.isContentEditable); }
        document.addEventListener('keydown', function(ev){

            var c=document.getElementById('callContainer'); if(!c||!c.classList.contains('active')) return;
            if(inField(ev.target)) return;
            var b=osxGetBinds();

            if(ev.repeat) return;
            if(ev.code===b.mic){ ev.preventDefault(); osxToggleMute(); }

            else if(ev.code===b.cam){ var cb=document.getElementById('toggleCamBtn'); if(cb&&cb.style.display!=='none') cb.click(); }
            else if(ev.code===b.screen){ var sb=document.getElementById('shareScreenBtn'); if(sb) sb.click(); }
            else if(ev.code===b.fullscreen){ var f=document.getElementById('fsCallBtn'); if(f) f.click(); }
        }, true);

        var cc=document.getElementById('callContainer');
        if(cc) cc.addEventListener('dblclick', function(ev){ if(ev.target&&ev.target.closest&&ev.target.closest('.call-controls')) return; var f=document.getElementById('fsCallBtn'); if(f) f.click(); });


    })();
    (function(){ const lv=document.getElementById('localVideo'); if(!lv) return; let dx=0,dy=0,drag=false; function down(e){ drag=true; const r=lv.getBoundingClientRect(); const pt=e.touches?e.touches[0]:e; dx=pt.clientX-r.left; dy=pt.clientY-r.top; } function move(e){ if(!drag) return; const pt=e.touches?e.touches[0]:e; lv.style.left=(pt.clientX-dx)+'px'; lv.style.top=(pt.clientY-dy)+'px'; lv.style.right='auto'; lv.style.bottom='auto'; } function up(){ drag=false; } lv.addEventListener('mousedown',down); document.addEventListener('mousemove',move); document.addEventListener('mouseup',up); lv.addEventListener('touchstart',down,{passive:true}); document.addEventListener('touchmove',move,{passive:true}); document.addEventListener('touchend',up); })();
})();
