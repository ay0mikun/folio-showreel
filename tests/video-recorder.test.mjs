import test from 'node:test';
import assert from 'node:assert/strict';
import {recordCanvasVideo} from '../dist/video-recorder.mjs';
function harness(mode='success'){
  const frames=[],draws=[];let stopped=0,captures=0;
  const track={stop:()=>stopped++,requestFrame:()=>captures++},canvas={captureStream:()=>({getTracks:()=>[track],getVideoTracks:()=>[track]})};
  class Recorder{
    constructor(){if(mode==='constructor')throw Error('unsupported');this.state='inactive';this.mimeType='video/webm'}
    start(){this.state='recording';if(mode==='error')queueMicrotask(()=>this.onerror?.({error:new Error('encoder rejected dimensions')}))}
    stop(){this.state='inactive';queueMicrotask(()=>{this.ondataavailable?.({data:new Blob(['frame'])});this.onstop?.()})}
  }
  const options={canvas,draw:time=>{draws.push(time);if(mode==='draw'&&draws.length>1)throw Error('draw failed')},duration:.1,mimeType:'video/webm',bitrate:1,Recorder,raf:fn=>{frames.push(fn);return frames.length},caf:()=>{}};
  return {options,frames,draws,get stopped(){return stopped},get captures(){return captures}};
}
test('the first requested video frame is zero even after a delayed encoder start',async()=>{const h=harness();const pending=recordCanvasVideo(h.options);h.frames.shift()(5000);h.frames.shift()(5100);const blob=await pending;assert.equal(blob.type,'video/webm');assert.deepEqual(h.draws,[0,0,.099]);assert.equal(h.stopped,1);assert.equal(h.captures,2)});
test('asynchronous encoder errors settle and release the stream',async()=>{const h=harness('error');await assert.rejects(recordCanvasVideo(h.options),/rejected dimensions/);assert.equal(h.stopped,1)});
test('failed encoder construction releases the stream',async()=>{const h=harness('constructor');await assert.rejects(recordCanvasVideo(h.options),/unsupported/);assert.equal(h.stopped,1)});
test('draw failures reject rather than leaving a stuck progress card',async()=>{const h=harness('draw');const pending=recordCanvasVideo(h.options);h.frames.shift()(5000);await assert.rejects(pending,/draw failed/);assert.equal(h.stopped,1)});
test('cancellation rejects with AbortError and releases resources',async()=>{const h=harness(),controller=new AbortController();const pending=recordCanvasVideo({...h.options,signal:controller.signal});controller.abort();await assert.rejects(pending,{name:'AbortError'});assert.equal(h.stopped,1)});
