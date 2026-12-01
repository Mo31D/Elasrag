import {test} from 'node:test';import assert from 'node:assert/strict';import {anchoredSun,pixelRatioLimit,recoveryAction,preferredRatio,adaptRatio} from '../engine/renderPolicy';
test('sun direction is invariant across positions and flight altitude',()=>{
 const offset=[-125,170,145] as const;
 for(const target of [[0,0,0],[900,120,-1800],[2500,180,16000]] as const){
  const p=anchoredSun(target,offset);assert.deepEqual(p.map((v,i)=>v-target[i]),[...offset]);
 }
});
test('pixel budgets hold on phones, tablets, desktops and rotation',()=>{
 for(const [w,h] of [[390,844],[844,390],[1024,1366],[3840,2160]])for(const tier of ['mobile','compatibility','desktop'] as const){
  const ratio=pixelRatioLimit(w,h,3,tier);assert.ok(ratio>0);assert.ok(w*h*ratio*ratio<=(tier==='mobile'?1800000:tier==='compatibility'?300000:3000000)+1);
 }
});
test('recover existing session once; never loop safe reloads',()=>{
 assert.equal(recoveryAction(true,false,1,false),'resume');
 assert.equal(recoveryAction(false,false,1,false),'restart-safe');
 assert.equal(recoveryAction(true,true,1,false),'restart-safe');
 assert.equal(recoveryAction(true,false,2,true),'manual');
});
test('balanced mobile avoids sub-native rendering on typical phone and tablet sizes',()=>{
 for(const [w,h] of [[390,844],[844,390],[768,1024],[1024,1366]]){
  const cap=pixelRatioLimit(w,h,3,'mobile');assert.ok(cap>=1);
  const initial=preferredRatio('mobile','auto',3,cap);assert.ok(initial>=1);
  let r=initial;for(let i=0;i<100;i++)r=adaptRatio(r,18,cap);assert.ok(r>=1);
  assert.ok(preferredRatio('mobile','high',3,cap)>=initial);
 }
 assert.ok(preferredRatio('compatibility','high',3,.65)<=.65);
 assert.equal(adaptRatio(1.2,35,1.5),1.2);
});