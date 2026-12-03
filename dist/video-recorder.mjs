import {createVideoClock} from './video-clock.mjs?v=b2ce2c9aa9';
// One attempt owns and releases every recorder, frame callback and timer.
export function recordCanvasVideo({canvas,draw,duration,mimeType,bitrate,fps=30,onProgress=()=>{},signal,Recorder=globalThis.MediaRecorder,raf=requestAnimationFrame,caf=cancelAnimationFrame}){
  return new Promise((resolve,reject)=>{
    let stream,recorder,frameID,stopTimer,watchdog,finished=false;
    const chunks=[],clock=createVideoClock(duration);
    let lastEncodedAt=-Infinity;
    const abort=()=>finish(new DOMException('Video creation cancelled.','AbortError'));
    function finish(error){
      if(finished)return;finished=true;caf(frameID);clearTimeout(stopTimer);clearTimeout(watchdog);signal?.removeEventListener('abort',abort);
      if(recorder){recorder.ondataavailable=recorder.onstop=recorder.onerror=null;if(recorder.state!=='inactive')try{recorder.stop()}catch{}}
      stream?.getTracks().forEach(track=>track.stop());
      if(error)reject(error);else if(!chunks.length)reject(new Error('The encoder returned no video frames.'));else resolve(new Blob(chunks,{type:recorder.mimeType||mimeType}));
    }
    if(signal?.aborted){abort();return}
    try{
      draw(0);stream=canvas.captureStream(fps);
      recorder=new Recorder(stream,{mimeType,videoBitsPerSecond:bitrate});
      recorder.ondataavailable=event=>{if(event.data.size)chunks.push(event.data)};
      recorder.onerror=event=>finish(event.error||new Error('Video encoder failed.'));
      recorder.onstop=()=>finish();
      signal?.addEventListener('abort',abort,{once:true});
      // A stalled encoder must never leave an endless progress dialog.
      watchdog=setTimeout(()=>finish(new Error('Video encoding timed out.')),Math.max(15000,duration*3000+10000));
      recorder.start(200);
      const track=stream.getVideoTracks()[0];
      const tick=now=>{
        if(finished)return;
        try{
          const time=clock(now);
          if(now-lastEncodedAt>=1000/fps||time>=duration){
            lastEncodedAt=now;draw(Math.min(time,Math.max(0,duration-.001)));track.requestFrame?.();onProgress(time);
          }
          if(time<duration)frameID=raf(tick);
          else stopTimer=setTimeout(()=>{if(!finished)try{recorder.stop()}catch(error){finish(error)}},Math.ceil(1000/fps));
        }catch(error){finish(error)}
      };
      frameID=raf(tick);
    }catch(error){finish(error)}
  });
}
