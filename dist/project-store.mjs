// Keep binary assets separate from frequently changed project settings.
// The current record and any changed assets are committed in one transaction.
export function projectRecords(snapshot,known=new Map()){
  const assets=new Map(),writes=[];
  const screens=snapshot.screens.map(({blob,...screen})=>{const key='screen:'+screen.id;assets.set(key,blob);return {...screen,assetKey:key}});
  let background=null;
  if(snapshot.background){const {blob,...meta}=snapshot.background;const key='background:'+meta.id;assets.set(key,blob);background={...meta,assetKey:key}}
  for(const [key,blob] of assets)if(known.get(key)!==blob)writes.push([key,blob]);
  return {record:{version:3,settings:{...snapshot.settings},screens,background},assets,writes,deletes:[...known.keys()].filter(key=>!assets.has(key))};
}
function read(request){return new Promise((resolve,reject)=>{request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error)})}
function complete(tx){return new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error||new Error('Storage transaction aborted.'));tx.onerror=()=>reject(tx.error)})}
export function createProjectStore(db){
  let known=new Map(),pending=Promise.resolve();
  return {
    async load(){
      const initial=db.transaction('projects').objectStore('projects');
      const [stored,keys]=await Promise.all([read(initial.get('current')),read(initial.getAllKeys())]);
      known=new Map(keys.filter(key=>typeof key==='string'&&/^(screen|background):/.test(key)).map(key=>[key,null]));
      if(!stored||stored.version!==3)return stored;
      const tx=db.transaction('projects'),store=tx.objectStore('projects');
      const entries=[...(stored.screens||[]),...(stored.background?[stored.background]:[])];
      const blobs=await Promise.all(entries.map(entry=>read(store.get(entry.assetKey))));
      entries.forEach((entry,index)=>{if(blobs[index])known.set(entry.assetKey,blobs[index])});
      return {...stored,screens:(stored.screens||[]).map((entry,index)=>({...entry,blob:blobs[index]})).filter(entry=>entry.blob),background:stored.background&&blobs.at(-1)?{...stored.background,blob:blobs.at(-1)}:null};
    },
    save(snapshot){
      const next=pending.catch(()=>{}).then(async()=>{
        const plan=projectRecords(snapshot,known),tx=db.transaction('projects','readwrite'),done=complete(tx),store=tx.objectStore('projects');
        try{for(const [key,blob] of plan.writes)store.put(blob,key);for(const key of plan.deletes)store.delete(key);store.put(plan.record,'current')}catch(error){tx.abort();await done.catch(()=>{});throw error}
        await done;known=plan.assets;
      });pending=next;return next;
    },
  };
}
export function openProjectDatabase(factory=globalThis.indexedDB){
  return new Promise((resolve,reject)=>{
    let request,settled=false;
    const fail=error=>{if(settled)return;settled=true;clearTimeout(timer);reject(error)};
    const timer=setTimeout(()=>fail(new Error('Device storage did not respond.')),4000);
    try{
      request=factory.open('folio-showreel',1);
      request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains('projects'))request.result.createObjectStore('projects')};
      request.onblocked=()=>fail(new Error('Device storage is blocked by another tab.'));
      request.onerror=()=>fail(request.error);
      request.onsuccess=()=>{if(settled){request.result.close();return}settled=true;clearTimeout(timer);request.result.onversionchange=()=>request.result.close();resolve(request.result)};
    }catch(error){fail(error)}
  });
}
