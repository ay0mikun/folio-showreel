import test from 'node:test';
import assert from 'node:assert/strict';
import {projectRecords} from '../dist/project-store.mjs';
const first={id:'one',name:'01.png',width:1200,height:800,blob:new Blob(['one'])};
const second={...first,id:'two',name:'02.png',blob:new Blob(['two'])};
const snapshot=(screens=[first,second],settings={seconds:.6},background=null)=>({screens,settings,background});
test('initial media writes keep binary data outside the current project record',()=>{
  const plan=projectRecords(snapshot());assert.equal(plan.writes.length,2);assert.equal(plan.record.version,3);assert.ok(plan.record.screens.every(screen=>!('blob'in screen)));assert.equal(plan.record.screens[0].assetKey,'screen:one');
});
test('timing, color, padding and reorder edits do not rewrite unchanged images',()=>{
  const known=projectRecords(snapshot()).assets;
  for(const settings of [{seconds:2},{padding:40},{solidColor:'#ff0000'}])assert.equal(projectRecords(snapshot([second,first],settings),known).writes.length,0);
});
test('only new assets are written and removed assets are deleted',()=>{
  const known=projectRecords(snapshot()).assets,third={...first,id:'three'};
  const plan=projectRecords(snapshot([second,third]),known);assert.deepEqual(plan.deletes,['screen:one']);assert.deepEqual(plan.writes.map(([key])=>key),['screen:three']);
});
test('uploaded backgrounds persist independently and unchanged backgrounds are reused',()=>{
  const bg={id:'background',name:'bg.jpg',blob:new Blob(['bg'])},initial=projectRecords(snapshot([first],{},bg));
  assert.equal(initial.writes.length,2);assert.equal(projectRecords(snapshot([first],{padding:8},bg),initial.assets).writes.length,0);
});
