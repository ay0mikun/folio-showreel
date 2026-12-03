// Audio is fetched/decoded once, after the first user gesture. No audio in exports.
export function createUISounds({urls,Context=globalThis.AudioContext||globalThis.webkitAudioContext,fetchAsset=globalThis.fetch,canPlay=()=>!document.hidden,now=()=>performance.now()}){
  let context=null;const names=Object.keys(urls);
  const buffers=new Map(),pending=new Map(),active=new Map(),generation=new Map(),last=new Map();
  function load(name){
    if(buffers.has(name))return Promise.resolve(buffers.get(name));
    if(pending.has(name))return pending.get(name);
    const promise=Promise.resolve().then(()=>fetchAsset(urls[name],{signal:AbortSignal.timeout(8000)})).then(response=>{if(!response.ok)throw Error('Sound unavailable');return response.arrayBuffer()}).then(bytes=>context.decodeAudioData(bytes)).then(buffer=>{buffers.set(name,buffer);pending.delete(name);return buffer},()=>{pending.delete(name);return null});
    pending.set(name,promise);return promise;
  }
  function prime(){
    if(!Context||!canPlay()||context?.state==='running'&&buffers.size===names.length)return;
    try{
      context??=new Context({latencyHint:'interactive'});
      if(context.state!=='running')context.resume().then(()=>{for(const name of names)load(name)}).catch(()=>{});
      else for(const name of names)if(!buffers.has(name)&&!pending.has(name))load(name);
    }catch{}
  }
  function stop(name){generation.set(name,(generation.get(name)||0)+1);const source=active.get(name);if(source)try{source.stop()}catch{}active.delete(name)}
  return {
    prime,
    async play(name,isCurrent=()=>true){
      if(!urls[name]||!context||context.state!=='running'||!canPlay())return false;
      const time=now(),interval=name==='click'?70:250;
      if(time-(last.get(name)??-Infinity)<interval)return false;
      last.set(name,time);stop(name);const token=generation.get(name);
      try{
        const buffer=await load(name);
        if(!buffer||token!==generation.get(name)||!canPlay()||!isCurrent()||now()-time>500)return false;
        if(name!=='click')stop('click');
        const source=context.createBufferSource(),gain=context.createGain();gain.gain.value=.8;
        source.buffer=buffer;source.connect(gain);gain.connect(context.destination);
        source.onended=()=>{source.disconnect();gain.disconnect();if(active.get(name)===source)active.delete(name)};
        active.set(name,source);source.start();return true;
      }catch{return false}
    },
    stop,
    stopAll(){for(const name of Object.keys(urls))stop(name)},
  };
}
