// Run with node work/sway/keep-three.cjs [wk]. All saves are in a disposable
// browser context. The only HTML replaced during this test is a scratch copy.
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {webkit,chromium}=require('./check.cjs');
const wk=process.argv.includes('wk');
const source=path.join(__dirname,'previous','six-before','Sway.html');
const updated=path.resolve(__dirname,'../../outputs/Sway.html');

// Exercise actual game controls. Shorten only the delays inside the test page.
async function playBoards(seedSave){
 const sleep=window.setTimeout;
 window.setTimeout=fn=>Promise.resolve().then(fn);
 function check(ok,text){if(!ok)throw Error(mode+' level '+(level+1)+' '+text)}
 async function idle(){
  for(let i=0;i<200&&busy;i++)await Promise.resolve();
  check(!busy,'did not finish animation');
 }
 const press=async sel=>{
  const el=document.querySelector(sel);
  check(el,'missing '+sel);
  el.dispatchEvent(new MouseEvent('click',{bubbles:true,detail:1}));
  await idle()
 };
 const guess=async(right=true)=>{
  const hits=state.hits,misses=state.misses;
  if(mode==='Cascade'){
   const index=state.board.findIndex((c,j)=>c&&!state.chosen.includes(j)&&(c===state.targets[0])===right);
   await press('[data-tile="'+index+'"]')
  }else if(mode==='Unwind'){
   const index=state.parts.findIndex((v,i)=>v&&(i===state.route[hits])===right);
   await press('[data-part="'+index+'"]')
  }else{
   const index=state.homes.findIndex((c,i)=>state.fill[i]<state.cap&&(c===state.queue[0])===right);
   await press('[data-home="'+index+'"]')
  }
  check(state.hits===hits+Number(right)&&state.misses===misses+Number(!right),'guess did not register correctly')
 };
 try{
  if(seedSave)await press('#sound');
  for(const name of ['Cascade','Unwind','Sort']){
   if(mode!==name)await press('[data-mode="'+name+'"]');
   check(mode===name,'mode did not switch');
   if(seedSave){
    await press('#start');
    for(let j=0;state.phase!=='won'&&j<30;j++)await guess();
    check(state.phase==='won'&&dialog.open,'expected a win dialog');
    await press('#sheet .primary');
    await press('#start');
    await guess(false);
    await press('#peek');
    // Capture a cascade plus one caught tile, a new route and a tube swap.
    const turns=mode==='Sort'?state.period+1:mode==='Unwind'?state.chunks[0]+1:4;
    for(let j=0;j<turns;j++)await guess()
   }else{
    check(JSON.stringify(state)===JSON.stringify(seed[name+'1']),'run differs from previous version');
    check(board.dataset.phase==='recall','missing recall phase');
    if(mode==='Cascade')check(board.querySelectorAll('[data-tile].covered').length===5,'incorrect concealed tile count');
    if(mode==='Unwind')check(getComputedStyle(board.querySelector('.tip')).display==='none','arrow visible in recall');
    if(mode==='Sort')check(!board.querySelector('.show-home'),'tube identity visible in recall');
    await guess()
   }
   check(level===1&&state.phase==='recall','expected level 2 in progress')
  }
  return JSON.parse(localStorage.getItem('sway-memory-v2'))
 }finally{window.setTimeout=sleep}
}

async function run(){
 const browser=await (wk?webkit:chromium).launch({headless:true});
 const scratch=fs.mkdtempSync(path.join(__dirname,'save-test-'));
 const file=path.join(scratch,'Sway.html');
 try{
  const context=await browser.newContext({viewport:{width:930,height:800},reducedMotion:'reduce'});
  const errors=[];
  async function loadVersion(src,tag){
   fs.writeFileSync(file,fs.readFileSync(src,'utf8')+'\n<!--save check '+tag+'-->');
   const page=await context.newPage();
   page.on('pageerror',err=>errors.push(err.message));
   await page.goto(pathToFileURL(file).href);
   assert.equal(await page.evaluate(()=>document.lastChild.nodeValue),'save check '+tag);
   return page
  }
  const old=await loadVersion(source,'before');
  const before=await old.evaluate(playBoards,true);
  assert.equal(before.mode,'Sort');
  assert.equal(before.sound,false);
  for(const name of ['Cascade','Unwind','Sort']){
   assert.equal(before.best[name+'0'].stars,3);
   assert(before.best[name+'0'].points>0);
   assert.equal(before.levels[name],1);
   assert.equal(before.runs[name+'1'].misses,1);
   assert.equal(before.runs[name+'1'].assists,1)
  }
  await old.close();
  const page=await loadVersion(updated,'after');
  assert.equal(await page.evaluate(()=>mode),'Sort');
  assert.equal(await page.evaluate(()=>save.sound),false);
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('sway-memory-v2'))),before);
  assert.deepEqual(await page.evaluate(()=>save.best),before.best);
  await page.evaluate(runs=>{window.seed=runs},before.runs);
  const after=await page.evaluate(playBoards,false);
  assert.deepEqual(after.best,before.best);
  assert.deepEqual(after.levels,before.levels);
  for(const name of ['Cascade','Unwind','Sort']){
   const key=name+'1';
   assert.equal(after.runs[key].hits,before.runs[key].hits+1);
   assert.equal(after.runs[key].misses,1);
   assert.equal(after.runs[key].assists,1)
  }
  await page.reload();
  assert.deepEqual(await page.evaluate(()=>save.runs),after.runs);
  assert.deepEqual(errors,[]);
  console.log((wk?'WebKit':'Chromium')+' passed. Retained mute, selected mode, three records, all partial boards and continued play after upgrading at the same URL.')
 }finally{
  await browser.close();
  if(fs.existsSync(file))fs.unlinkSync(file);
  fs.rmdirSync(scratch)
 }
}
run().catch(error=>{console.error(error);process.exitCode=1});
