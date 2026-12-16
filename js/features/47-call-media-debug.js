/* OSANTIX · Диагностика медиа звонка
   Фича-модуль (блок патча). */
(function(){
  window.osxCallDebug = async function(){
    try{
      const rv=document.getElementById('remoteVideo'), lv=document.getElementById('localVideo');
      const out={secure:window.isSecureContext, pc: pc ? {connectionState:pc.connectionState, iceConnectionState:pc.iceConnectionState, signalingState:pc.signalingState} : null,
        local: localStream ? localStream.getTracks().map(t=>({kind:t.kind,enabled:t.enabled,muted:t.muted,readyState:t.readyState,label:t.label})) : [],
        remote: rv&&rv.srcObject ? rv.srcObject.getTracks().map(t=>({kind:t.kind,enabled:t.enabled,muted:t.muted,readyState:t.readyState,label:t.label})) : [],
        remoteVideo:{muted:rv&&rv.muted, volume:rv&&rv.volume, paused:rv&&rv.paused}, localVideo:{paused:lv&&lv.paused}};
      if(pc&&pc.getStats){ const pairs=[]; (await pc.getStats()).forEach(r=>{ if(r.type==='candidate-pair'&& (r.selected||r.state==='succeeded')) pairs.push({state:r.state,currentRoundTripTime:r.currentRoundTripTime,bytesSent:r.bytesSent,bytesReceived:r.bytesReceived}); }); out.pairs=pairs; }
      console.table(out.local); console.table(out.remote); console.log('OSANTIX call debug', out); return out;
    }catch(e){ console.warn(e); return null; }
  };
})();
