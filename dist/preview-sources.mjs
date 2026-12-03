// Small source rasters avoid resampling multi-megapixel originals every preview frame.
// Export rendering continues to use the original images.
export function createPreviewSources(makeCanvas=()=>document.createElement('canvas'),limit=4){
  const cache=new Map();
  return {
    get(source,width,height){
      const scale=Math.min(1,width/source.width,height/source.height);
      if(scale>=1)return source;
      const w=Math.max(1,Math.round(source.width*scale)),h=Math.max(1,Math.round(source.height*scale)),key=source.id;
      let entry=cache.get(key);cache.delete(key);
      if(entry&&(entry.width!==w||entry.height!==h||entry.original!==source.image)){entry.image.width=entry.image.height=1;entry=null}
      if(!entry){const image=makeCanvas();image.width=w;image.height=h;const c=image.getContext('2d');if(!c)return source;c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(source.image,0,0,w,h);entry={...source,image,original:source.image,width:w,height:h,sourceWidth:source.width,sourceHeight:source.height}}
      cache.set(key,entry);
      while(cache.size>limit){const key=cache.keys().next().value;const old=cache.get(key);old.image.width=old.image.height=1;cache.delete(key)}
      // Native dimensions still determine placement and corner geometry.
      return {...entry,width:entry.sourceWidth,height:entry.sourceHeight};
    },
    clear(){for(const item of cache.values())item.image.width=item.image.height=1;cache.clear()},
  };
}
