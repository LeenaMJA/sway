// A saved seed recreates the same board, palette and legal escape order.
const Trail=(()=>{
 function make(level=0,seed=0){
  if(!Number.isInteger(level)||level<0||level>=Unwind.levels)throw new RangeError('Unknown trail');
  seed=seed>>>0;
  let r=seed^Math.imul(level+1,0x9e3779b9);
  function pick(length){
   r=(r+0x6d2b79f5)|0;
   let t=Math.imul(r^(r>>>15),r|1);
   t^=t+Math.imul(t^(t>>>7),t|61);
   return Math.floor(((t^(t>>>14))>>>0)*length/4294967296);
  }
  const start=Unwind.make(level),n=start.n,transform=pick(8);
  const colors=[1,2,3,4,5];
  for(let i=colors.length-1;i>0;i--){
   const j=pick(i+1);
   [colors[i],colors[j]]=[colors[j],colors[i]];
  }
  function transformCell(k){
   let x=k%n,y=Math.floor(k/n);
   if(transform&1)[x,y]=[y,x];
   if(transform&2)x=n-1-x;
   if(transform&4)y=n-1-y;
   return x+y*n;
  }
  const parts=start.parts.map(p=>({color:colors[p.color-1],path:p.path.map(transformCell)}));
  const route=[];
  let probe={...start,parts};
  while(!probe.won){
   const clear=[];
   probe.parts.forEach((p,i)=>{if(p&&Unwind.ray(probe,i).blocker===-1)clear.push(i)});
   if(!clear.length)throw new Error('No escape route');
   const i=clear[pick(clear.length)];
   route.push(i);
   probe=Unwind.move(probe,i).state;
  }
  // End each board with its longest sequence. Balance the shorter sequences
  // at the start so a player never finishes with a one-step leftover.
  const span=level<3?4:level<10?5:level<16?6:7;
  const warmups=Math.ceil(route.length/span)-1;
  const chunks=[];
  let remaining=route.length-span;
  for(let k=warmups;k>0;k--){
   const len=Math.floor(remaining/k);
   chunks.push(len);
   remaining-=len;
  }
  chunks.push(span);
  return {...start,parts,route,chunks,seed};
 }
 function chunk(s){
  const cleared=s.parts.reduce((count,p)=>count+(p===null),0);
  let start=0;
  for(let number=0;number<s.chunks.length;number++){
   const end=start+s.chunks[number];
   if(cleared<end)return {sequence:s.route.slice(start,end),index:cleared-start,number};
   start=end;
  }
  return {sequence:[],index:0,number:s.chunks.length};
 }
 return {levels:Unwind.levels,make,chunk};
})();
