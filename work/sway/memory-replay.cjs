const {test,chromium,webkit}=require('./check.cjs'),assert=require('node:assert/strict');
const wk=process.argv.includes('wk');
test(async(p,snap)=>{
 const errors=[];p.on('pageerror',error=>errors.push(error.message));
 await p.emulateMedia({reducedMotion:'reduce'});
 const result=await p.evaluate(async()=>{
  // Speed up pauses for automated UI traversal only.
  const realTimeout=window.setTimeout;
  window.setTimeout=(cb,duration,...args)=>Promise.resolve().then(()=>cb(...args));
  const idle=async()=>{
   for(let j=0;j<120&&busy;j++)await Promise.resolve();
   if(busy)throw Error('not idle')
  };
  const check=(pred,message)=>{if(!pred)throw Error(mode+' '+(level+1)+' step '+state.hits+' '+message)};
  const stats={};
  try{
   for(const m of names){
    stats[m]=0;
    for(let i=0;i<Memory.counts[m];i++){
     check(level===i&&mode===m&&state.phase==='preview','wrong level');
     document.getElementById('start').click();await idle();
     let steps=0;
     while(state.phase!=='won'){
      if(state.phase==='preview'&&mode==='Swap'){
       document.getElementById('start').click();await idle()
      }
      check(steps++<25&&state.phase==='recall','phase');
      if(extras[mode]){
       const k=extras[mode].answer(state);
       if(mode==='Echo')check(board.querySelectorAll('.echo-cover').length===state.line.length,'queue exposed');
       if(mode==='Patch')check(!board.querySelector('.patch-grid .patch-ring:not(.patch-ghost)'),'anchor exposed');
       if(mode==='Swap')check(board.querySelectorAll('.swaps .pair-pick').length===(state.picked===null?0:1),'selection');
       locate(k).click()
      }else if(mode==='Cascade'){
       const k=state.board.findIndex((c,j)=>c===state.targets[0]&&!state.chosen.includes(j));
       check(tile(k).classList.contains('covered'),'answer uncovered');
       tile(k).click()
      }else if(mode==='Unwind'){
       const g=part(state.route[state.hits]);
       check(getComputedStyle(g.querySelector('.tip')).display==='none','arrow visible');
       g.dispatchEvent(new MouseEvent('click',{bubbles:true}))
      }else{
       const k=state.homes.indexOf(state.queue[0]);
       check(!home(k).classList.contains('show-home'),'color exposed');
       home(k).click()
      }
      await idle();check(state.hits===steps,'dropped move')
     }
     check(dialog.open&&dialog.querySelectorAll('.stars .lit').length===3,'did not get three stars');
     check(!state.misses&&!state.assists,'false penalty');stats[m]+=state.hits;
     dialog.querySelector('.primary').click();
     await idle()
    }
   }
   return {stats,total:Object.keys(save.best).length,mode,phase:state.phase}
  }finally{window.setTimeout=realTimeout}
 });
 console.log(result);assert.equal(result.total,104);
 await p.reload();await p.waitForTimeout(120);assert.equal(await p.evaluate('Object.keys(save.best).length'),104);
 await p.locator('[data-mode="Unwind"]').click();
 await p.locator('#start').click();
 await p.waitForTimeout(620);
 await p.locator('[data-mode="Sort"]').click();
 await p.waitForTimeout(1200);assert.equal(await p.evaluate('mode+state.phase'),'Sortpreview');
 assert.deepEqual(errors,[]);console.log('All 104 levels, records, three stars and interrupted playback passed')
},wk?webkit:chromium)
