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
import {qualityRatio,qualityProfile,classifyConnection,initialAutoLevel,nextAutoLevel,streamLimit} from '../engine/renderPolicy';
test('manual tiers separate iPad quality and ultra reaches UHD on a 1080p viewport',()=>{
 const ratios=(['low','medium','high','ultra'] as const).map(q=>qualityRatio(1366,1024,2,'mobile',q));
 assert.ok(ratios.every((v,i)=>i===0||v>ratios[i-1]));
 assert.equal(qualityRatio(1920,1080,2,'desktop','ultra'),2);
 assert.equal(qualityRatio(1080,1920,2,'mobile','ultra'),2);
 assert.equal(qualityProfile('ultra').shadow,2048);
 assert.equal(qualityProfile('ultra').anisotropy,16);
});
test('UHD and GPU bounds hold at arbitrary display sizes',()=>{
 for(const [w,h] of [[390,844],[1366,1024],[3840,2160],[5120,2880],[800,2200]])for(const tier of ['desktop','mobile','compatibility'] as const)for(const q of ['low','medium','high','ultra'] as const){
  const r=qualityRatio(w,h,3,tier,q);
  assert.ok(r>0&&Math.max(w,h)*r<=3840+.001&&Math.min(w,h)*r<=2160+.001&&w*h*r*r<=8294400+1);
  assert.ok(Math.max(w,h)*qualityRatio(w,h,3,tier,q,2048)<=2048+.001);
 }
});
test('auto starts conservatively, uses real FPS hysteresis and adapts streaming to connection',()=>{
 assert.equal(classifyConnection({saveData:true,downlink:50}),'constrained');
 assert.equal(classifyConnection({},.8),'constrained');
 assert.equal(classifyConnection({},30),'fast');
 assert.equal(classifyConnection({}),'unknown');
 assert.equal(initialAutoLevel('mobile',8,undefined,'unknown'),'medium');
 assert.equal(initialAutoLevel('mobile',8,8,'constrained'),'low');
 assert.equal(initialAutoLevel('desktop',8,8,'fast'),'high');
 assert.equal(nextAutoLevel('ultra',20,0,false,'fast').level,'high');
 assert.equal(nextAutoLevel('medium',60,0,false,'fast').level,'medium');
 assert.equal(nextAutoLevel('medium',60,1,false,'fast').level,'high');
 assert.equal(nextAutoLevel('medium',60,3,true,'fast').level,'medium');
 assert.equal(nextAutoLevel('medium',60,1,false,'constrained').level,'medium');
 assert.equal(streamLimit('constrained',false,true),1);
 assert.equal(streamLimit('fast',false,true),2);
 assert.equal(streamLimit('fast',true,true),3);
});
