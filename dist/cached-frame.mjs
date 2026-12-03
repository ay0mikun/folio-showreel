// Preserve capture timestamps without repainting an unchanged multi-megapixel frame.
export function createCachedFrame(context,paint,key,makeCanvas=()=>document.createElement('canvas')){
  const stamp=makeCanvas();stamp.width=stamp.height=1;const sample=stamp.getContext('2d');let previous;
  return {
    draw(time){const next=key(time);if(next!==previous||!sample){paint(time);if(sample)sample.drawImage(context.canvas,0,0,1,1,0,0,1,1);previous=next}else context.drawImage(stamp,0,0)},
    release(){stamp.width=stamp.height=1;previous=undefined},
  };
}
