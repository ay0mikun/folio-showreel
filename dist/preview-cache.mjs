import {transitionEase} from './composition.mjs?v=dbd62bb743';
// A key describes the painted pixels, including clamped Stiff transition holds.
export function previewFrameKey(width,height,time,screens,settings,background){
  const index=Math.min(screens.length-1,Math.floor(Math.max(0,time)/settings.seconds)),local=time-index*settings.seconds;
  const opacity=index<screens.length-1&&local>settings.seconds-settings.fade?transitionEase((local-settings.seconds+settings.fade)/settings.fade,settings.feel):0;
  const current=opacity>=1?index+1:index,blending=opacity>0&&opacity<1;
  return JSON.stringify([width,height,screens[current]?.url,blending?screens[index+1]?.url:null,blending?opacity:0,settings.background,settings.solidColor,settings.gradient,settings.padding,settings.radius,background?.url]);
}
