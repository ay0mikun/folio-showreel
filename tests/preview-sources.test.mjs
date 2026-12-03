import test from 'node:test';
import assert from 'node:assert/strict';
import {createPreviewSources} from '../dist/preview-sources.mjs';
function harness(){const canvases=[];const cache=createPreviewSources(()=>{const image={draws:0,getContext:()=>({drawImage:()=>image.draws++})};canvases.push(image);return image},2);return {cache,canvases}}
const source=id=>({id,width:4920,height:2768,image:{}});
test('multi-megapixel originals are resized once per preview size',()=>{const {cache,canvases}=harness(),s=source('a');const first=cache.get(s,1000,600);cache.get(s,1000,600);assert.equal(canvases.length,1);assert.equal(canvases[0].draws,1);assert.equal(first.width,4920);assert.ok(first.image.width<=1000)});
test('preview buffers are bounded and freed on resize or clear',()=>{const {cache,canvases}=harness(),a=source('a');cache.get(a,1000,600);cache.get(a,500,300);assert.equal(canvases[0].width,1);cache.get(source('b'),500,300);cache.get(source('c'),500,300);assert.equal(canvases[1].width,1);cache.clear();assert.ok(canvases.every(image=>image.width===1))});
test('native-size rendering retains the original source',()=>{const {cache,canvases}=harness(),s=source('a');assert.equal(cache.get(s,6000,4000),s);assert.equal(canvases.length,0)});
