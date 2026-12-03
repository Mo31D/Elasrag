import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE);
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const dir=process.env.SMOKE_OUTPUT||'smoke-evidence';
await mkdir(dir,{recursive:true});
let page;
const diagnostics=[];
try{
 // A failed entry module must offer a working retry before React exists.
 const entryURL='http://127.0.0.1:4173/LakelandRush/';
 const recovery=await browser.newPage({viewport:{width:390,height:650},isMobile:true,hasTouch:true});
 try {
   await recovery.route('**/assets/index-*.js', route=>route.abort(), {times:1});
   await recovery.goto(entryURL, {waitUntil:'domcontentloaded',timeout:90000});
   const retry=recovery.getByRole('button',{name:'Try again'});
   await retry.waitFor();
   await recovery.addInitScript(()=>Object.defineProperty(window,'localStorage',{
     get(){throw new DOMException('Storage unavailable','SecurityError');}
   }));
   // Leave the optional font CSS pending on the second navigation.
   await recovery.route('https://fonts.googleapis.com/**', ()=>{});
   await retry.click({noWaitAfter:true});
   await recovery.getByRole('button',{name:'Explore freely',exact:true}).click({timeout:120000});
   await recovery.getByRole('button',{name:'Toggle free flight'}).waitFor();
   console.log('PASS: retry reaches Free Roam with storage denied and font CSS pending');
 } finally { await recovery.close(); }
 page=await browser.newPage({viewport:{width:390,height:650},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 const errors=[];page.on('pageerror',e=>{errors.push(e.message);diagnostics.push('pageerror: '+e.stack);console.error(e);});
 page.on('console',msg=>{if(msg.type()==='error'||msg.type()==='warning')diagnostics.push(msg.type()+': '+msg.text());});
 page.on('requestfailed',req=>diagnostics.push('requestfailed: '+req.url()+' '+req.failure()?.errorText));
 page.on('response',res=>{if(res.status()>=400)diagnostics.push('HTTP '+res.status()+' '+res.url());});
 const startup=Date.now();
 await page.goto('http://127.0.0.1:4173/LakelandRush/',{waitUntil:'domcontentloaded',timeout:60000});
 await page.getByRole('button',{name:'Explore freely',exact:true}).waitFor({timeout:150000});
 console.log('STARTUP_READY_MS',Date.now()-startup);
 const raceIds=await page.locator('[data-route-mode="sprint"]').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('data-route-id')));
 assert.ok(raceIds.length>=7,'all seven currently mapped race routes present');
 console.log('MAPPED_RACES',raceIds.join(','));
 const title=page.getByTestId('title-scroll');
 const layout=await title.evaluate(e=>({h:e.clientHeight,scroll:e.scrollHeight,touch:getComputedStyle(e).touchAction}));
 assert.ok(layout.scroll>layout.h,'title must overflow vertically on small screens');
 assert.equal(layout.touch,'pan-y');
 await title.evaluate(e=>e.scrollTop=e.scrollHeight);
 assert.ok(await title.evaluate(e=>e.scrollTop)>0,'title scroll must move');
 await page.screenshot({path:dir+'/title.png'});
 await page.getByRole('button',{name:'Explore freely',exact:true}).click({timeout:60000});
 const stick=page.getByTestId('floating-joystick');
 await stick.waitFor({timeout:120000});const before=await stick.boundingBox();
 const bird=page.getByRole('button',{name:'Toggle free flight'});
 assert.equal(await bird.getAttribute('aria-pressed'),'false');
 const canvas=page.getByTestId('game-canvas-mount');
 await page.mouse.move(200,240);await page.mouse.down();await page.mouse.move(260,250,{steps:3});await page.mouse.up();
 const after=await stick.boundingBox();assert.deepEqual(before,after,'camera drag must not move joystick');
 for(const viewport of [{width:1024,height:768},{width:768,height:1024},{width:390,height:650}]){
  await page.setViewportSize(viewport);
  const zone=page.getByTestId('floating-joystick-zone');
  await page.waitForFunction(({width,height})=>{const z=document.querySelector('[data-testid="floating-joystick-zone"]')?.getBoundingClientRect();return z&&Math.abs(z.width-width/2)<2&&Math.abs(z.height-height/4)<2&&Math.abs(z.y-height*.75)<2;},viewport);
  const z=await zone.boundingBox(),idle=await stick.boundingBox();
  assert.ok(z&&idle);
  assert.ok(Math.abs(z.width-viewport.width/2)<2&&Math.abs(z.height-viewport.height/4)<2&&Math.abs(z.y-viewport.height*.75)<2,'movement zone is the lower-left 50% width, 25% height');
  assert.ok(viewport.height-idle.y-idle.height>=47,'default stick raised above bottom');
  // Check the actual touch origin and the visual disc's intentional edge clamp.
  const x=z.x+z.width*.72,y=z.y+z.height*.28;
  const radius=Math.min(55,z.width/2,z.height/2);
  const clamp=(v,size)=>Math.max(radius,Math.min(size-radius,v));
  const expectedX=z.x+clamp(x-z.x,z.width),expectedY=z.y+clamp(y-z.y,z.height);
  await page.mouse.move(x,y);await page.mouse.down();
  await page.waitForFunction(({expectedX,expectedY})=>{const r=document.querySelector('[data-testid="floating-joystick"]')?.getBoundingClientRect();return r&&Math.abs(r.x+r.width/2-expectedX)<2&&Math.abs(r.y+r.height/2-expectedY)<2;},{expectedX,expectedY});
  const floating=await stick.boundingBox();assert.ok(floating);
  assert.ok(floating.x>=z.x-1&&floating.y>=z.y-1&&floating.x+floating.width<=z.x+z.width+1&&floating.y+floating.height<=z.y+z.height+1,'floating disc remains inside movement zone');
  await page.mouse.move(x,y-24,{steps:3});await page.mouse.up();
  await page.waitForFunction(idle=>{const r=document.querySelector('[data-testid="floating-joystick"]')?.getBoundingClientRect();return r&&Math.abs(r.x-idle.x)<1&&Math.abs(r.y-idle.y)<1;},idle);
  assert.deepEqual(await stick.boundingBox(),idle,'release restores idle position');
 }
 for(const pace of ['Walk','Jog','Run']){const b=page.getByRole('button',{name:pace,exact:true});await b.click();assert.equal(await b.getAttribute('aria-pressed'),'true');}
 await bird.click();await page.waitForFunction(()=>document.querySelector('[aria-label="Toggle free flight"]')?.getAttribute('aria-pressed')==='true');
 await page.getByRole('button',{name:'Fly up',exact:true}).waitFor();await page.getByRole('button',{name:'Fly down',exact:true}).waitFor();
 const flightBox=await bird.boundingBox(),upBox=await page.getByRole('button',{name:'Fly up',exact:true}).boundingBox();assert.ok(flightBox&&upBox);assert.ok(Math.abs(flightBox.x-upBox.x)<3,'flight toggle aligned with ascend control');assert.ok(flightBox.y+flightBox.height<=upBox.y&&upBox.y-flightBox.y-flightBox.height<20,'flight toggle immediately above flight controls');
 await page.waitForTimeout(1200);await page.screenshot({path:dir+'/flight.png'});
 await bird.click();await page.getByRole('button',{name:'Jump (tap twice for double jump)',exact:true}).waitFor();
 assert.equal(await bird.getAttribute('aria-pressed'),'false');
 assert.equal(await canvas.evaluate(e=>getComputedStyle(e).touchAction),'none');
 await page.screenshot({path:dir+'/ground.png'});
 await page.getByRole('button',{name:'Open world map'}).click();
 const local=page.getByLabel('Ambleside and Waterhead approaches');
 await local.waitFor();
 const original=await local.getAttribute('viewBox');
 await page.getByRole('button',{name:'Zoom map in'}).click();
 assert.notEqual(await local.getAttribute('viewBox'),original);
 await page.getByRole('button',{name:'Reset map view'}).click();
 assert.equal(await local.getAttribute('viewBox'),original);
 const picnicMarker=local.getByRole('button',{name:'Lakeside Picnic',exact:true});
 const picnicCentre=await picnicMarker.locator('circle').first().evaluate(circle=>{const bounds=circle.getBoundingClientRect();return {x:bounds.x+bounds.width/2,y:bounds.y+bounds.height/2};});
 await page.touchscreen.tap(picnicCentre.x,picnicCentre.y);
 assert.equal(await picnicMarker.getAttribute('aria-pressed'),'true','visible Lakeside Picnic marker selects the nearest place even when touch areas overlap');
 await page.screenshot({path:dir+'/picnic-map-marker.png'});
 await local.getByRole('button',{name:'Bridge House',exact:true}).evaluate(marker=>marker.dispatchEvent(new MouseEvent('click',{bubbles:true})));
 assert.equal(await local.getByRole('button',{name:'Bridge House',exact:true}).getAttribute('aria-pressed'),'true','assistive click selects the focused marker');
 await local.getByRole('button',{name:'Bridge House',exact:true}).click();
 await page.getByRole('button',{name:'Set waypoint',exact:true}).click();
 await page.getByRole('button',{name:'Clear waypoint',exact:true}).waitFor();
 await page.getByRole('button',{name:'Windermere basin',exact:true}).click();
 await page.getByLabel('Windermere basin destinations').getByRole('button',{name:'Windermere',exact:true}).click();
 await page.getByRole('button',{name:'Set waypoint',exact:true}).click();
 await page.screenshot({path:dir+'/regional-map.png'});
 await page.getByRole('button',{name:'Ambleside & Waterhead',exact:true}).click();
 await page.getByRole('button',{name:'Bridge House',exact:true}).last().click();
 await page.getByRole('button',{name:'Fast travel',exact:true}).click();
 await page.getByTestId('floating-joystick').waitFor({timeout:60000});
 await page.getByRole('button',{name:'Clear waypoint',exact:true}).waitFor();
 await page.screenshot({path:dir+'/arrival.png'});
 await page.waitForFunction(()=>!!document.querySelector('[data-testid="world-renderer"]')?.getAttribute('data-render-stats'));
 const stats=await page.getByTestId('world-renderer').evaluate(el=>JSON.parse(el.getAttribute('data-render-stats')));
 assert.ok(stats.sunOffset.every((v,i)=>Math.abs(v-stats.sunVector[i])<1e-5),'light direction stays fixed after fast travel');
 console.log('RENDER_STATS',JSON.stringify(stats));
 // Check actual autonomous shop interaction and seat/backpack lifecycle.
 if(process.env.CRUISE_SMOKE==='1'){
   await page.goto('http://127.0.0.1:4173/LakelandRush/?safe=1&leisure-test=1',{waitUntil:'domcontentloaded'});
   await page.getByRole('button',{name:'Explore freely',exact:true}).click({timeout:150000});
   await page.getByRole('button',{name:'Open world map'}).click();
   await page.getByRole('button',{name:'Lakeside Picnic',exact:true}).last().click();
   await page.getByRole('button',{name:'Set waypoint',exact:true}).click();
   await page.getByRole('button',{name:'Close Map'}).click();
   await page.getByRole('button',{name:'Clear waypoint'}).waitFor();
   await page.getByTestId('business-info-button').click({timeout:60000});
   await page.getByRole('dialog',{name:'Lakeside Picnic information'}).waitFor();
   await page.getByRole('button',{name:'Menu & prices',exact:true}).click();
   await page.getByText('Luxury Lakes ice cream (single)',{exact:true}).waitFor();
   await page.getByText('£3.50',{exact:true}).first().waitFor();
   await page.screenshot({path:dir+'/picnic-business-profile.png'});
   await page.getByRole('button',{name:'Close place information'}).click();
   await page.getByRole('button',{name:'Clear waypoint'}).click();
   const marker=page.getByTestId('picnic-door-actions');
   const enter=marker.getByRole('button',{name:'Enter shop',exact:true});
   const buy=marker.getByRole('button',{name:'Buy ice cream',exact:true});
   await enter.waitFor({timeout:60000});
   assert.equal((await enter.innerText()).trim(),'','door interaction is icon-only');
   assert.equal((await buy.innerText()).trim(),'','ice cream interaction is icon-only');
   await page.keyboard.press('e');
   const leave=page.getByRole('button',{name:'Leave shop',exact:true});
   await leave.waitFor({timeout:60000});
   assert.equal(await page.getByRole('button',{name:'Cancel purchase',exact:true}).count(),0,'E enters without starting a purchase');
   // In the shallower customer room, walk towards the coolers and turn to the sweets shelf.
   await page.keyboard.down('w');try{await page.waitForTimeout(1750);}finally{await page.keyboard.up('w');}
   for(let i=0;i<2;i++){
     await page.mouse.move(120,310);await page.mouse.down();await page.mouse.move(270,310,{steps:5});await page.mouse.up();
   }
   const shelfMarker=page.getByTestId('picnic-shelf-marker');
   await shelfMarker.waitFor({timeout:25000});
   // The browse experience must work even if the shop's image CDN is unavailable.
   await page.route('https://www.lakesidepicnic.co.uk/**/*.webp',r=>r.abort());
   await shelfMarker.tap();
   const shelf=page.getByTestId('picnic-shelf-dialog');
   await shelf.waitFor();
   await shelf.getByRole('button',{name:'Romney’s Kendal Mint Cake',exact:true}).click();
   await shelf.getByRole('button',{name:/Brown Kendal Mint Cake/}).click();
   const shopLink=shelf.getByRole('link',{name:/View on shop site/});
   assert.equal(await shopLink.getAttribute('href'),'https://www.lakesidepicnic.co.uk/products/brown-kendal-mint-cake-85g/index.html');
   await shelf.getByTestId('picnic-pack-fallback').first().waitFor();
   await shelf.getByRole('button',{name:'Add to virtual basket'}).click();
   await shelf.getByText('1 virtual item',{exact:true}).waitFor();
   await shelf.getByRole('button',{name:'Add to virtual basket'}).click();
   await shelf.getByText('2 virtual items',{exact:true}).waitFor();
   await shelf.getByRole('button',{name:'Remove one from virtual basket'}).click();
   await shelf.getByText('1 virtual item',{exact:true}).waitFor();
   await page.screenshot({path:dir+'/picnic-product-shelf.png'});
   await page.keyboard.press('Escape');await shelf.waitFor({state:'hidden'});
   await shelfMarker.tap();await shelf.getByText('1 virtual item',{exact:true}).waitFor();
   await shelf.getByRole('button',{name:'Close shelf'}).click();
   await leave.click();
   await page.unroute('https://www.lakesidepicnic.co.uk/**/*.webp');
   console.log('PASS: shallow shop entry, interactive sweets shelf and offline image fallback');

   await buy.click({timeout:60000});
   const iceMenu=page.getByTestId('ice-cream-menu');
   await iceMenu.getByRole('button',{name:'Close ice cream menu'}).click();
   await buy.waitFor({timeout:15000});
   await buy.click();
   await iceMenu.getByRole('button',{name:'Mint Choc Chip',exact:true}).click();
   await page.screenshot({path:dir+'/picnic-flavour-selector.png'});
   await iceMenu.getByRole('button',{name:/Buy virtually/}).click();
   const purchaseStart=Date.now();
   await page.getByText('Buying ice cream…',{exact:true}).waitFor();
   await page.waitForFunction(()=>{
     const canvas=document.querySelector('[data-testid="world-renderer"]');
     const served=Number(canvas?.getAttribute('data-picnic-service')??0);
     const render=JSON.parse(canvas?.getAttribute('data-render-stats')??'{}');
     return render.interior==='lakeside-picnic'&&served>=1.55&&served<2.65&&canvas?.getAttribute('data-picnic-authored')==='mint';
   },{},{timeout:60000});
   await page.screenshot({path:dir+'/picnic-j9-handoff.png'});

   await page.getByText('Buying ice cream…',{exact:true}).waitFor({state:'hidden',timeout:90000});
   await leave.waitFor();
   await leave.click();
   await page.getByText(/^Ice cream · /).waitFor();
   console.log('PURCHASE_WALL_MS',Date.now()-purchaseStart);
   await page.getByRole('button',{name:'Walk',exact:true}).click();
   const sit=page.getByRole('button',{name:'Sit down',exact:true});
   if(!(await sit.isVisible())){await page.keyboard.down('KeyD');try{await sit.waitFor({timeout:15000});}finally{await page.keyboard.up('KeyD');}}
   await sit.click();await page.getByRole('button',{name:'Stand up',exact:true}).waitFor();
   await page.waitForFunction(()=>JSON.parse(document.querySelector('[data-testid="world-renderer"]')?.getAttribute('data-leisure')||'{}').transition===true);
   await page.screenshot({path:dir+'/picnic-seating-transition.png'});
   await page.waitForFunction(()=>{const d=JSON.parse(document.querySelector('[data-testid="world-renderer"]')?.getAttribute('data-leisure')||'{}');return d.seated&&d.bagOnGround&&d.ice>0&&d.authoredFlavours==='mint';});
   await page.screenshot({path:dir+'/picnic-seated.png'});
   await page.waitForFunction(()=>{const d=JSON.parse(document.querySelector('[data-testid="world-renderer"]')?.getAttribute('data-leisure')||'{}');return d.seated&&d.iceLick>.98&&d.iceContactError<.025;},{},{timeout:30000});
   await page.screenshot({path:dir+'/picnic-lip-contact.png'});
   const standStart=Date.now();
   await page.keyboard.down('KeyW');
   try{await page.waitForFunction(()=>{const d=JSON.parse(document.querySelector('[data-testid="world-renderer"]')?.getAttribute('data-leisure')||'{}');return d.seated===false&&d.bagOnGround===false&&d.transition===false&&d.moveIntent===true;});}finally{await page.keyboard.up('KeyW');}
   await page.getByRole('button',{name:'Stand up',exact:true}).waitFor({state:'hidden'});
   console.log('STAND_WALL_MS',Date.now()-standStart);
   console.log('PASS: picnic purchase, ice cream, seat and backpack lifecycle');
 }
 // Dedicated 3D guide smoke check: actual connected route, one renderer, return.
 if(process.env.CRUISE_SMOKE==='1'){
   await page.goto('http://127.0.0.1:4173/LakelandRush/?safe=1',{waitUntil:'domcontentloaded'});
   await page.getByRole('button',{name:'Explore freely',exact:true}).click({timeout:150000});
   await page.getByRole('button',{name:'Open 3D guide'}).click();
   await page.getByTestId('guide-overlay').waitFor();
   await page.getByRole('button',{name:'Choose starting point'}).click();
   await page.getByRole('textbox',{name:'Search places'}).fill('Lakeside Picnic');
   await page.getByRole('button',{name:'Lakeside Picnic',exact:true}).click();
   await page.getByRole('button',{name:'Choose destination'}).click();
   await page.getByRole('textbox',{name:'Search places'}).fill('Bridge House');
   await page.getByRole('button',{name:'Bridge House',exact:true}).click();
   await page.getByTestId('guide-distance').waitFor({timeout:60000});
   assert.equal(await page.getByTestId('world-renderer').count(),1);
   await page.screenshot({path:dir+'/guide-route.png'});
   await page.getByRole('button',{name:'Preview journey'}).click();
   await page.getByRole('button',{name:'Pause journey preview'}).waitFor();
   await page.getByRole('button',{name:'Pause journey preview'}).click();
   await page.getByRole('button',{name:'Close guide'}).click();
   await page.getByTestId('floating-joystick').waitFor({timeout:60000});
   assert.deepEqual(errors,[],'no uncaught errors in 3D guide');
   console.log('PASS: connected route in same WebGL context, preview and return to player');
 }
 // Dedicated photographic viewpoints ensure the correct custom landmark really loads
 // in the full streamed world, not just in the geometry unit tests.
 if(process.env.CRUISE_SMOKE==='1'){
   for(const name of ['inn','hills']){
     await page.goto('http://127.0.0.1:4173/LakelandRush/?landmark-test='+name,{waitUntil:'domcontentloaded'});
     await page.getByRole('button',{name:'Explore freely',exact:true}).click({timeout:150000});
     await page.waitForFunction(name=>document.querySelector('[data-testid="world-renderer"]')?.getAttribute('data-landmark-ready')===name,name,{timeout:90000});
     await page.setViewportSize({width:1024,height:768});
     await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
     let landmarkImage=await page.screenshot({path:dir+'/landmark-'+name+'.png'}),captureAttempts=1;
     while(landmarkImage.length<=100000&&captureAttempts<9){
       await page.waitForTimeout(500);
       landmarkImage=await page.screenshot({path:dir+'/landmark-'+name+'.png'});
       captureAttempts++;
     }
     console.log('LANDMARK_CAPTURE',name,{captureAttempts,bytes:landmarkImage.length});
     assert.ok(landmarkImage.length>100000,'landmark screenshot should contain rendered scenery, not an empty canvas');
     assert.deepEqual(errors,[],'no uncaught errors rendering '+name);
     console.log('PASS: landmark loaded and rendered '+name);
   }
   await page.setViewportSize({width:390,height:650});
 }
 // Run all mapped sprint levels in the same browser session, then repeat one.
 // This covers route selection, launch, cleanup, and returning from distant towns.
 await page.getByRole('button',{name:'Pause and settings menu'}).click();
 await page.getByRole('button',{name:'Main Menu',exact:true}).click();
 for(const id of [...raceIds,raceIds[0]]){
   const choice=page.locator('[data-route-id="'+id+'"]');
   await choice.click();
   const t=Date.now();
   await page.getByRole('button',{name:'Start race',exact:true}).click();
   await page.getByTestId('hud-score').waitFor({timeout:60000});
   await page.waitForFunction(()=>document.body.dataset.state==='playing');
   console.log('RACE_READY_MS',id,Date.now()-t);
   await page.waitForTimeout(650);
   assert.equal(await page.getByTestId('world-renderer').count(),1);
   await page.getByRole('button',{name:'Pause Game [P]',exact:true}).click();
   await page.getByRole('button',{name:'Main Menu',exact:true}).click();
   await page.getByTestId('title-scroll').waitFor({timeout:30000});
   assert.deepEqual(errors,[],'no uncaught errors after '+id);
 }
 console.log('PASS: all mapped sprint levels and repeated race launch');
 // Simulate the exact browser context-loss event and exercise the recovery link.
 await page.getByTestId('world-renderer').evaluate(canvas=>{
   const gl=canvas.getContext('webgl2');const ext=gl?.getExtension('WEBGL_lose_context');
   if(!ext)throw Error('Missing WEBGL_lose_context');window.__smokeContextExtension=ext;ext.loseContext();
 });
 await page.getByRole('button',{name:'Restart in compatibility mode'}).waitFor({timeout:15000});
 await page.evaluate(()=>window.__smokeContextExtension.restoreContext());
 await page.getByRole('button',{name:'Restart in compatibility mode'}).waitFor({state:'hidden',timeout:15000});
 await page.waitForFunction(()=>JSON.parse(document.querySelector('[data-testid="world-renderer"]')?.getAttribute('data-render-stats')||'{}').tier==='compatibility');
 console.log('PASS: restored original WebGL context without page reload');
 await page.getByTestId('world-renderer').evaluate(canvas=>canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext());
 await page.getByRole('button',{name:'Restart in compatibility mode'}).waitFor({timeout:15000});
 await page.getByRole('button',{name:'Restart in compatibility mode'}).click();
 await page.waitForURL(/safe=1/);
 await page.getByRole('button',{name:'Explore freely',exact:true}).waitFor({timeout:150000});
 await page.getByRole('button',{name:'Explore freely',exact:true}).click();
 await page.getByTestId('floating-joystick').waitFor({timeout:60000});
 console.log('PASS: simulated context loss and compatibility restart');
 if(process.env.CRUISE_SMOKE==='1'){
   await page.goto('http://127.0.0.1:4173/LakelandRush/?safe=1&cruise-test=1',{waitUntil:'domcontentloaded'});
   await page.getByRole('button',{name:'Explore freely',exact:true}).click({timeout:150000});
   const down=page.getByRole('button',{name:'Fly down',exact:true});
   await down.waitFor();const box=await down.boundingBox();assert.ok(box);
   await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();
   await page.getByRole('button',{name:'Take the helm',exact:true}).waitFor({timeout:15000});await page.mouse.up();
   await page.getByRole('button',{name:'Take the helm',exact:true}).click();
   await page.getByRole('button',{name:'Stop steamer',exact:true}).waitFor();
   const accel=page.getByTestId('accelerator-pedal'),b=await accel.boundingBox();assert.ok(b);
   await page.mouse.move(b.x+b.width/2,b.y+b.height/2);await page.mouse.down();
   await page.waitForFunction(()=>Number(document.querySelector('[data-testid="cruise-status"]')?.getAttribute('data-speed'))>1,{},{timeout:15000});await page.mouse.up();
   await page.getByRole('button',{name:'Stop steamer',exact:true}).click();
   await page.waitForFunction(()=>Number(document.querySelector('[data-testid="cruise-status"]')?.getAttribute('data-speed'))<.1);
   await page.getByRole('button',{name:'Become passenger',exact:true}).click();
   await page.getByRole('button',{name:'Take the helm',exact:true}).waitFor();
   await page.screenshot({path:dir+'/steamer-passenger.png'});
   await page.getByRole('button',{name:'Leave steamer',exact:true}).click();
   await page.getByRole('button',{name:'Take the helm',exact:true}).waitFor({state:'hidden'});
   console.log('PASS: flight landing, captain acceleration, stop, passenger and leave steamer');
 }
 assert.deepEqual(errors,[],'uncaught browser errors');console.log('PASS: title scroll, floating joystick at phone and tablet sizes, pace labels, camera gesture, flight toggle, altitude buttons, landing control, gameplay gesture CSS');
 }catch(error){
  if(page){
    const body=await page.locator('body').innerText({timeout:3000}).catch(()=>'(body unavailable)');
    diagnostics.push('body: '+body.slice(0,5000));
    await page.screenshot({path:dir+'/failure.png',timeout:5000}).catch(()=>{});
  }
  console.error(diagnostics.join('\n'));
  await writeFile(dir+'/diagnostics.txt',diagnostics.join('\n'));
  throw error;
}finally{await browser.close();}
