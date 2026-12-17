const {test,chromium,webkit}=require('./check.cjs'),a=require('node:assert/strict');
const wk=process.argv.includes('wk'),suffix=wk?'-wk':'';
test(async (p,shot)=>{
 p.setDefaultTimeout(3000);
 const ev=cmd=>p.evaluate(cmd),snap=async n=>{await p.mouse.move(4,4);await p.waitForTimeout(120);await shot('six-'+n+suffix)};
 const click=s=>p.locator(s).click(),tab=m=>click('[data-mode="'+m+'"]');
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 const idle=async()=>{
  for(let i=0;i<100;i++){if(!await ev('busy'))return;await p.waitForTimeout(50)}
  throw Error('Game stuck')
 };
 const answer=()=>ev('extras[mode].answer(state)');
 const hit=async(i)=>{await click('[data-play="'+(i??await answer())+'"]');await idle()};
 const start=async()=>{await click('#start');await idle()};
 const act=async m=>{
  await tab(m);await snap(m+'-intro');
  await start();await snap(m+'-recall');
  const wrong=await ev("mode==='Swap'?state.live.findIndex((c,i)=>state.original[i]===c):mode==='Echo'?state.line[0]===1?2:1:Patch.answer(state)===0?1:0");
  await hit(wrong);a.equal(await ev('state.misses'),1);
  if(m==='Echo'){await p.keyboard.press(String(await answer()));await idle()}else await hit();
  a.equal(await ev('state.hits'),1);
  await snap(m+'-hit');
  const old=await ev('JSON.stringify(state)');await p.reload();await p.waitForTimeout(130);
  a.equal(await ev('JSON.stringify(state)'),old);
  await click('#peek');await p.waitForTimeout(200);await snap(m+'-peek');await idle();
  a.equal(await ev('state.assists'),1);a.equal(await ev('state.streak'),0);
  await click('#help');await snap(m+'-help');await p.keyboard.press('Escape');
  for(let n=0;n<14&&await ev('state.phase!=="won"');n++){
   if(await ev('state.phase==="preview"'))await start();
   await hit()
  }
  a(await ev("state.phase==='won'&&dialog.open"));
  await click('#sheet .primary');a.equal(await ev('level'),1);
  a.deepEqual(errors,[]);console.log('Passed clicks, wrong guess, save, peek, finish, advance in',m);
 };
 await snap('main');
 for(const mode of ['Patch','Echo','Swap'])await act(mode);
 await click('[data-skin=glass]');
 for(const [width,height] of [[375,590],[390,844],[320,568],[1440,900],[844,390]]){
  await p.setViewportSize({width,height});
  for(const name of ['Patch','Echo','Swap']){
   await ev("openLevel('"+name+"',15,true)");
   if(width===390)await snap(name+'-large');
   await start();
   if(width===375||width===844||width===1440)await snap(name+'-'+width);
   const info=await ev(`[document.documentElement.scrollWidth,document.documentElement.scrollHeight,Array.from(document.querySelectorAll('#modes button')).every(b=>b.clientWidth>=b.scrollWidth-1),Array.from(document.querySelectorAll('[data-play]')).every(b=>{const r=b.getBoundingClientRect();return r.width>=24&&r.height>=24})]`);
   a(info[0]<=width+1&&info[1]<=height+1&&info[2]&&info[3],JSON.stringify([name,width,height,info]));
   await hit();
  }
 }
 console.log('Six tabs, 5 sizes, largest boards and overlays passed',suffix);a.deepEqual(errors,[]);
 await p.emulateMedia({reducedMotion:'reduce'});
 const seen=new Set();
 for(let i=0;i<5;i++){
  const seed=await ev('Array.from({length:500},(_,j)=>j).find(seed=>Echo.make(15,seed).line[0]==='+(i+1)+')');
  await ev("openLevel('Echo',15,true);record(Memory.make('Echo',15,"+seed+"));draw()");
  await start();await p.keyboard.press(String(i+1));await idle();
  a.equal(await ev('state.hits'),1);a.equal(await ev('state.misses'),0);seen.add(i+1)
 }
 a.equal(seen.size,5);a.deepEqual(errors,[]);console.log('All 5 Echo keys passed',suffix)
},wk?webkit:chromium)
