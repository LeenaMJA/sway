const Unwind=(()=>{
 function make(level=0){
  const [n,parts]=jamBoards[level];
  return {n,level,parts:parts.map(([color,...path])=>({color,path})),par:parts.length,won:false}
 }
 function ray(s,i){
  const a=s.parts[i].path,head=a[a.length-1],d=head-a[a.length-2],dx=Math.abs(d)===1?d:0,dy=dx?0:d/s.n;
  const scan=[];
  let x=head%s.n+dx,y=Math.floor(head/s.n)+dy;
  while(x>=0&&x<s.n&&y>=0&&y<s.n){scan.push(y*s.n+x);x+=dx;y+=dy}
  const j=scan.find(k=>s.parts.some(p=>p&&p.path.includes(k)));
  const blocker=j===undefined?-1:s.parts.findIndex(p=>p&&p.path.includes(j));
  return {blocker,scan,dx,dy,dist:blocker<0?scan.length+1:scan.indexOf(j)+1}
 }
 function move(s,i){
  if(!s.parts[i]||s.won||ray(s,i).blocker>=0)return null;
  const parts=s.parts.slice();parts[i]=null;
  return {state:{...s,parts,won:parts.every(a=>!a)}}
 }
 function hint(s){
  const free=s.parts.map((p,i)=>p&&ray(s,i).blocker<0?i:-1).filter(i=>i!==-1);
  if(!free.length)return null;
  const weights=free.map(i=>s.parts.reduce((n,p,j)=>n+(p&&ray(s,j).blocker===i?1:0),0));
  return free[weights.indexOf(Math.max(...weights))]
 }
 return {levels:jamBoards.length,make,move,ray,hint}
})();
