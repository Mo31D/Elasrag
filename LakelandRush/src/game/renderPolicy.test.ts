import {test} from 'node:test';import assert from 'node:assert/strict';import {anchoredSun,pixelRatioLimit,recoveryAction} from '../engine/renderPolicy';
test('sun direction is invariant across positions and flight altitude',()=>{
 const offset=[-125,170,145] as const;
 for(const target of [[0,0,0],[900,120,-1800],[2500,180,16000]] as const){
  const p=anchoredSun(target,offset);assert.deepEqual(p.map((v,i)=>v-target[i]),[...offset]);
 }
});
test('pixel budgets hold on phones, tablets, desktops and rotation',()=>{
 for(const [w,h] of [[390,844],[844,390],[1024,1366],[3840,2160]])for(const tier of ['mobile','compatibility','desktop'] as const){
  const ratio=pixelRatioLimit(w,h,3,tier);assert.ok(ratio>0);assert.ok(w*h*ratio*ratio<=(tier==='mobile'?500000:tier==='compatibility'?300000:2200000)+1);
 }
});
test('recover existing session once; never loop safe reloads',()=>{
 assert.equal(recoveryAction(true,false,1,false),'resume');
 assert.equal(recoveryAction(false,false,1,false),'restart-safe');
 assert.equal(recoveryAction(true,true,1,false),'restart-safe');
 assert.equal(recoveryAction(true,false,2,true),'manual');
});