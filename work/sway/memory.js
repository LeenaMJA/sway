// All concealed information lives in the run. A miss never changes the answer.
const extras={Patch,Echo,Swap};
const Memory=(()=>{
 const counts={Cascade:20,Unwind:Trail.levels,Sort:18};
 for(const [name,game] of Object.entries(extras))counts[name]=game.levels;
 const directions=['down','left','up','right'];
 function random(seed){
  let r=seed>>>0;
  return n=>{r=(Math.imul(1664525,r)+1013904223)>>>0;return Math.floor(n*r/4294967296)}
 }
 function shuffled(a,pick){
  const out=a.slice();
  for(let i=a.length-1;i>0;i--){const j=pick(i+1);[out[i],out[j]]=[out[j],out[i]]}
  return out
 }
 function make(mode,level,seed){
  if(!Object.hasOwn(counts,mode)||!Number.isInteger(level)||level<0||level>=counts[mode])throw Error('Unknown level');
  const pick=random(seed),ids=shuffled([1,2,3,4,5],pick);
  const s={mode,level,seed,phase:'preview',hits:0,misses:0,assists:0,streak:0,peak:0,points:0};
  if(extras[mode])return {...s,...extras[mode].make(level,seed)};
  if(mode==='Cascade'){
   const groups=[3,3,3,4,4,4,5,5,5,5,6,6,6,6,7,7,7,8,8,8][level];
   const n=Math.ceil(Math.sqrt(groups*3));
   const colors=ids.slice(0,Math.min(groups,ids.length));
   const targets=[...colors,...shuffled(colors,pick).slice(0,groups-colors.length)];
   // Last trio flies home on its own. Avoid two identical final targets.
   let order=shuffled(targets,pick);
   if(order.at(-1)===order.at(-2)){
    const j=order.findIndex(c=>c!==order.at(-1));
    [order[j],order[order.length-2]]=[order[order.length-2],order[j]]
   }
   const pool=targets.flatMap(c=>[c,c,c]);
   const board=shuffled(pool,pick);
   // Spread vacant spaces evenly, leaving a full grid on the first three boards.
   if(n===4&&groups===4){for(const i of [0,3,12,15])board.splice(i,0,0)}
   else while(board.length<n*n)board.splice(pick(board.length+1),0,0);
   const falls=targets.map((_,i)=>level<2?'down':directions[(i+level-2)%4]);
   Object.assign(s,{n,board,targets:order,chosen:[],falls,total:groups})
  }
  if(mode==='Unwind')Object.assign(s,Trail.make(level,seed));
  if(mode==='Sort'){
   const k=level<3?3:level<8?4:5,cap=(level<2||level===3||level===8)?3:4;
   const homes=ids.slice(0,k),fill=homes.map(()=>0),queue=[];
   for(let j=0;j<cap;j++){
    const round=shuffled(homes,pick);
    if(round[0]===queue.at(-1))round.push(round.shift());
    queue.push(...round)
   }
   // Repeated adjacent colors are rare, with different runs on every play.
   for(let j=1;j<queue.length-2;j++)if(pick(4)===0&&queue[j+1]!==queue[j-1]&&queue[j]!==queue[j+2]){
    [queue[j],queue[j+1]]=[queue[j+1],queue[j]]
   }
   Object.assign(s,{homes,cap,fill,queue,total:queue.length,period:[5,4,3,4,4,3,3,2,4,4,3,3,3,2,2,2,1,1][level]})
  }
  return s
 }
 function compress(s,clear,dir){
  const n=s.n,board=Array(n*n).fill(0),moves=[];
  const vert=dir==='up'||dir==='down',reverse=dir==='right'||dir==='down';
  for(let line=0;line<n;line++){
   const cell=x=>{const j=reverse?n-1-x:x;return vert?line+n*j:n*line+j};
   let write=0;
   for(let j=0;j<n;j++){
    const a=cell(j);
    if(!s.board[a]||clear.includes(a))continue;
    const b=cell(write++);board[b]=s.board[a];
    if(a!==b)moves.push([a,b])
   }
  }
  return {board,moves}
 }
 function take(s,i,swipe){
  if(s.phase!=='recall'||!Number.isInteger(i))return null;
  let next={...s},good=false,bonus=0;
  let fx={i};
  if(extras[s.mode]){
   const result=extras[s.mode].move(s,i);
   if(!result)return null;
   ({next,good,fx}=result);
   bonus=fx.bonus||0
  }else if(s.mode==='Cascade'){
   if(!s.board[i]||s.chosen.includes(i))return null;
   good=s.board[i]===s.targets[0];
   if(good){
    next.chosen=[...s.chosen,i];
    if(next.chosen.length===3){
     fx.clear=next.chosen;
     fx.dir=directions.includes(swipe)?swipe:s.falls[0];
     const result=compress(s,fx.clear,fx.dir);
     fx.moves=result.moves;next.board=result.board;next.chosen=[];
     next.targets=s.targets.slice(1);next.falls=s.falls.slice(1);bonus=60;
     if(next.targets.length===1){
      fx.sweep=next.board;next.board=next.board.map(()=>0);next.targets=[];next.phase='won';bonus+=90
     }
    }
   }
  }else if(s.mode==='Unwind'){
   if(!s.parts[i])return null;
   const {sequence,index}=Trail.chunk(s),ray=Unwind.ray(s,i);
   fx.direction=ray.dx?(ray.dx<0?'left':'right'):(ray.dy<0?'up':'down');
   good=sequence[index]===i;
   if(good){
    const result=Unwind.move(s,i);
    if(!result)throw Error('Route became blocked');
    next=result.state;
    fx.direct=swipe===fx.direction;
    if(fx.direct)bonus+=40;
    fx.end=index===sequence.length-1;
    if(fx.end){bonus+=60;next.phase=next.won?'won':'preview'}
   }
  }else{
   if(!s.homes[i]||s.fill[i]>=s.cap)return null;
   good=s.queue[0]===s.homes[i];
   if(good){
    next.queue=s.queue.slice(1);next.fill=s.fill.slice();next.fill[i]++;
    if(next.fill[i]===s.cap){bonus+=60;fx.full=true}
    if(!next.queue.length)next.phase='won';
    const open=next.fill.map((v,k)=>v<s.cap?k:-1).filter(k=>k!==-1);
    if(open.length>1&&(s.hits+1)%s.period===0){
     const choose=random(s.seed^Math.imul(s.hits+1,0x9e3779b9));
     const [a,b]=shuffled(open,choose);
     fx.swap=[a,b];fx.landed={...next};
     for(const field of ['homes','fill']){
      const arr=next[field].slice();
      [arr[a],arr[b]]=[arr[b],arr[a]];next[field]=arr
     }
    }
   }
  }
  if(good){
   next.hits++;next.streak++;next.peak=Math.max(next.streak,next.peak);
   fx.earned=50+10*Math.min(10,next.streak-1)+bonus;
   next.points+=fx.earned
  }else{next.streak=0;next.misses++}
  return {next,good,fx}
 }
 function rating(s){
  if(s.phase!=='won')return 0;
  const mistakes=s.misses+s.assists*2;
  return !mistakes?3:mistakes<=Math.max(2,s.hits/3)?2:1
 }
 return {counts,make,take,rating}
})();
