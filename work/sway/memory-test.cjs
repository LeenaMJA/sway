'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const source=['jamlevels.js','unwind.js','trail.js','patch.js','echo.js','swap.js','memory.js']
 .map(f=>fs.readFileSync(path.join(__dirname,f),'utf8')).join('\n');
const {Memory:M,Trail}=Function(source+'\nreturn {Memory,Trail}')();
const eq=assert.deepEqual;
const stats={runs:0,hits:0,misses:0,swaps:0,swapsWithDifferentFill:0,direct:0,previews:0,clears:0,sweeps:0,replayed:0};
const dirs=['left','right','up','down'];
const occupied=a=>a.filter(v=>v!==0).sort();
const clone=o=>JSON.parse(JSON.stringify(o));
function histogram(a){return [1,2,3,4,5].map(c=>a.filter(x=>c===x).length)}
// Resolve compression independently by stable compaction of complete rows/columns.
function checkFall(s,fx,t,i,swipe){
 const dir=swipe||s.falls[0];
 eq(fx.dir,dir);eq(fx.clear,[...s.chosen,i]);
 const n=s.n,vertical=dir==='up'||dir==='down',towardEnd=dir==='right'||dir==='down';
 const filled=Array(n*n).fill(0),motion=[];
 for(let row=0;row<n;row++){
  const line=Array.from({length:n},(_,col)=>vertical?row+col*n:row*n+col);
  const surviving=line.filter(a=>s.board[a]&&!fx.clear.includes(a));
  const shift=towardEnd?n-surviving.length:0;
  surviving.forEach((a,k)=>{
   const b=line[k+shift];
   filled[b]=s.board[a];
   if(a!==b)motion.push([a,b]);
  });
 }
 eq([...fx.moves].sort(),motion.sort());
 eq(t.chosen,[]);
 if(s.targets.length===2){
  eq(fx.sweep,filled);
  eq(occupied(filled),Array(3).fill(s.targets[1]));
  assert.ok(t.board.every(x=>x===0));
  eq(t.targets,[]);eq(t.phase,'won');
  stats.sweeps++;
 }else{
  eq(t.board,filled);eq(t.targets,s.targets.slice(1));eq(t.falls,s.falls.slice(1));
 }
 stats.clears++;
}
function checkHome(s,fx,t,i){
 const fill=s.fill.slice(),homes=s.homes.slice();
 fill[i]++;
 eq(!!fx.full,fill[i]===s.cap);
 const open=fill.filter(k=>k<s.cap).length;
 eq(!!fx.swap,open>1&&(s.hits+1)%s.period===0);
 if(fx.swap){
  eq(fx.landed.homes,homes);eq(fx.landed.fill,fill);eq(fx.landed.queue,t.queue);
  eq(fx.swap.length,2);
  const [a,b]=fx.swap;
  assert.ok(a!==b&&fill[a]<s.cap&&fill[b]<s.cap);
  stats.swaps++;if(fill[a]!==fill[b])stats.swapsWithDifferentFill++;
  [homes[a],homes[b]]=[homes[b],homes[a]];
  [fill[a],fill[b]]=[fill[b],fill[a]];
 }
 eq(t.fill,fill);eq(t.homes,homes);eq(t.queue,s.queue.slice(1));
 homes.forEach((color,j)=>eq(fill[j]+t.queue.filter(c=>c===color).length,s.cap));
 eq(t.phase,t.queue.length?'recall':'won');
}
function exit(s,i){
 const p=s.parts[i].path,d=p.at(-1)-p.at(-2);
 return d===1?'right':d===-1?'left':d===s.n?'down':'up';
}
function checkRating(s){
 eq(M.rating(s),0+(s.phase==='won'?(s.misses===0&&s.assists===0?3:
  s.misses+2*s.assists<=Math.max(s.hits/3,2)?2:1):0));
}
function run(mode,level,seed,withMiss){
 let s=M.make(mode,level,seed),initial=s;
 const tape=[];
 eq(s.phase,'preview');eq(s.hits,0);eq(s.streak,0);eq(s.peak,0);eq(s.points,0);
 const count=mode==='Cascade'?3*(s.total-1):mode==='Unwind'?s.route.length:s.queue.length;
 if(mode==='Cascade'){
  eq(s.n*s.n,s.board.length);
  eq(s.targets.length,s.total);
  assert.notEqual(s.targets.at(-1),s.targets.at(-2));
  eq(histogram(s.board),histogram(s.targets).map(v=>v*3));
 }else if(mode==='Sort'){
  eq(s.total,s.cap*s.homes.length);
  eq(s.homes.length,new Set(s.homes).size);
  assert.ok(!s.queue.some((c,i)=>c===s.queue[i-1]));
 }
 let streak=0,peak=0,points=0,misses=0;
 for(let h=0;h<count;h++){
  if(s.phase==='preview'){
   eq(M.take(s,0),null);s={...s,phase:'recall'};stats.previews++;
  }
  eq(s.phase,'recall');checkRating(s);
  for(const bad of [null,NaN,1.3,-1,100,'1'])eq(M.take(s,bad),null);
  const all=mode==='Cascade'?s.board:mode==='Sort'?s.homes:s.parts;
  let right=[],wrong=[];
  all.forEach((p,i)=>{
   if(!p||s.chosen?.includes(i)||s.fill?.[i]===s.cap&&mode==='Sort'){
    eq(M.take(s,i),null);return;
   }
   const hit=mode==='Cascade'?p===s.targets[0]:mode==='Sort'?p===s.queue[0]:s.route[h]===i;
   (hit?right:wrong).push(i);
  });
  assert.ok(right.length>0);
  if(withMiss&&wrong.length&&(seed+h)%3===0){
   const j=wrong[(seed+h)%wrong.length];
   const result=M.take(s,j,'right');
   eq(result.good,false);eq(result.next,{...s,misses:++misses,streak:0});
   stats.misses++;s=result.next;streak=0;tape.push([j,'right']);
  }
  const i=right[(seed+h)%right.length];
  const swipe=mode==='Unwind'&&!withMiss?exit(s,i):withMiss?dirs[(h+seed)%4]:undefined;
  const before=h%5===0?JSON.stringify(s):null;
  const {good,next:t,fx}=M.take(s,i,swipe);
  if(before!==null)eq(JSON.stringify(s),before);
  tape.push([i,swipe]);eq(good,true);
  let bonus=0;
  if(mode==='Cascade'){
   if(s.chosen.length===2){checkFall(s,fx,t,i,swipe);bonus=60+(s.targets.length===2?90:0)}
   else{eq(t.board,s.board);eq(t.chosen,[...s.chosen,i]);eq(t.targets,s.targets)}
  }else if(mode==='Sort'){
   checkHome(s,fx,t,i);
   if(s.fill[i]===s.cap-1)bonus=60;
  }else{
   const {sequence,index}=Trail.chunk(s);
   eq(sequence[index],i);eq(fx.direction,exit(s,i));eq(fx.direct,swipe===fx.direction);
   eq(fx.end,index+1===sequence.length);
   eq(t.phase,h===count-1?'won':fx.end?'preview':'recall');
   eq(t.parts[i],null);
   if(fx.direct){bonus+=40;stats.direct++}
   if(fx.end)bonus+=60;
  }
  const gain=50+Math.min(streak*10,100)+bonus;
  points+=gain;streak++;peak=Math.max(peak,streak);
  eq(fx.earned,gain);eq(t.points,points);eq(t.streak,streak);eq(t.peak,peak);
  eq(t.hits,h+1);eq(t.misses,misses);
  stats.hits++;s=t;
 }
 eq(s.phase,'won');eq(M.take(s,0),null);
 if(!withMiss)eq(M.rating(s),3);
 for(let assists=0;assists<5;assists++)checkRating({...s,assists});
 if(seed%8===0){
  let r=M.make(mode,level,seed);
  eq(initial,r);
  for(const args of tape){
   r=clone(r);
   if(r.phase==='preview')r.phase='recall';
   r=M.take(r,...args).next;
  }
  eq(r,s);stats.replayed++;
 }
 stats.runs++;
 return JSON.stringify(mode==='Cascade'?[initial.board,initial.targets]:mode==='Unwind'?[initial.parts,initial.route]:[initial.homes,initial.queue]);
}
eq(M.counts,{Cascade:20,Unwind:18,Sort:18,Patch:16,Echo:16,Swap:16});
for(const mode of ['Cascade','Unwind','Sort']){
 const n=M.counts[mode];
 for(const l of [-1,NaN,n,1.5])assert.throws(()=>M.make(mode,l,0));
 let min=Infinity;
 for(let l=0;l<n;l++){
  const variants=new Set();
  for(let k=0;k<256;k++){
   const seed=k===255?0xffffffff:Math.imul(k,0x9e3779b9)>>>0;
   variants.add(run(mode,l,seed,false));
   run(mode,l,seed,true);
  }
  min=Math.min(min,variants.size);
 }
 console.log(mode,n,'levels, at least',min,'distinct variants per 256 seeds');
 assert.ok(min>200);
}
console.log(stats);
