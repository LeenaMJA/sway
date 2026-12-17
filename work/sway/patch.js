// Patch • restore a little mosaic one piece at a time.
const Patch=(()=>{
 // Rows are separated by '/'. Rotations keep each stamp within 3x3.
 const shapes=['11','111','11/1','11/11','111/1','111/01','11/011','010/111/010'];
 const plans=[
  [4,'210'],[4,'120'],[4,'320'],[4,'420'],
  [4,'3210'],[5,'5120'],[5,'4610'],[5,'5342'],
  [5,'62100'],[5,'43120'],[5,'56210'],[5,'73210'],
  [6,'65420'],[6,'45321'],[6,'76421'],[6,'74563']
 ];
 function make(level,seed){
  const [n,plan]=plans[level];
  let r=seed^Math.imul(0x9e3779b9,level+1);
  function pick(bound){
   r=(Math.imul(r,1664525)+1013904223)>>>0;
   return Math.floor(bound*r/4294967296)
  }
  function mix(a){
   for(let i=a.length-1;i>0;i--){const j=pick(i+1);[a[i],a[j]]=[a[j],a[i]]}
   return a
  }
  const colors=mix([1,2,3,4,5]);
  const pieces=[],taken=new Set();
  const variants=Array.from(plan,id=>{
   const coords=[];
   shapes[id].split('/').forEach((line,y)=>Array.from(line).forEach((v,x)=>{if(v==='1')coords.push([x,y])}));
   const opts=new Map();
   for(let k=0;k<8;k++){
    const points=coords.map(([x,y])=>{
     if(k&1)[x,y]=[y,x];
     return [k&2?-x:x,k&4?-y:y]
    });
    const left=Math.min(...points.map(p=>p[0])),top=Math.min(...points.map(p=>p[1]));
    const shape=points.map(([x,y])=>(y-top)*n+x-left).sort((a,b)=>a-b);
    if(opts.has(shape.join()))continue;
    const w=Math.max(...shape.map(i=>i%n))+1,h=Math.floor(shape.at(-1)/n)+1;
    const fits=[];
    for(let y=0;y<=n-h;y++)for(let x=0;x<=n-w;x++)fits.push(shape.map(i=>i+y*n+x));
    opts.set(shape.join(),mix(fits))
   }
   return mix([...opts.values()])
  });
  // Reject placements that would let the player deduce a later answer by
  // elimination. Each orientation must still fit at least three ways.
  function place(k){
   if(k===variants.length)return true;
   for(const orientation of variants[k]){
    const free=orientation.filter(fit=>fit.every(i=>!taken.has(i)));
    if(free.length<3)continue;
    for(const cells of free){
     cells.forEach(i=>taken.add(i));
     pieces.push({color:colors[k],cells:mix([...cells])});
     if(place(k+1))return true;
     pieces.pop();cells.forEach(i=>taken.delete(i))
    }
   }
   return false
  }
  if(!place(0))throw Error('Unable to place patches');
  return {n,pieces,placed:0,total:pieces.length}
 }
 function answer(s){return s.pieces[s.placed]?.cells[0]??null}
 function occupied(s){
  return new Set(s.pieces.slice(0,s.placed).flatMap(p=>p.cells))
 }
 function move(s,i){
  if(s.phase!=='recall'||!Number.isInteger(i)||i<0||i>=s.n*s.n||occupied(s).has(i)||!s.pieces[s.placed])return null;
  const good=i===answer(s),next={...s},fx={i};
  if(good){
   next.placed++;
   if(next.placed===s.total){next.phase='won';fx.bonus=60}
  }
  return {next,good,fx}
 }
 function offsets(p,n){
  const a=p.cells[0];
  return p.cells.map(i=>[i%n-a%n,Math.floor(i/n)-Math.floor(a/n)])
 }
 // A ghost depends only on the shape in the tray and occupied squares.
 function footprint(s,i,used){
  const cells=[];
  for(const [x,y] of offsets(s.pieces[s.placed],s.n)){
   const u=x+i%s.n,v=y+Math.floor(i/s.n),j=v*s.n+u;
   if(u<0||u>=s.n||v<0||v>=s.n||used.has(j))return [];
   cells.push(j)
  }
  return cells
 }
 function stampTray(el,s,show){
  const p=s.pieces[s.placed];
  if(!p)return;
  const coords=offsets(p,s.n),xs=coords.map(c=>c[0]),ys=coords.map(c=>c[1]);
  const x=Math.min(...xs),y=Math.min(...ys);
  const message=show&&s.phase==='preview'?'First':'Place';
  const tray=create('patch-tray','div',el);
  create('patch-label','span',tray).textContent=message;
  const piece=create('patch-sample','div',tray);
  const cols=Math.max(...xs)-x+1,rows=Math.max(...ys)-y+1;
  piece.style.setProperty('--p-cols',cols);
  piece.style.setProperty('--p-rows',rows);
  piece.style.setProperty('--p-unit',[0,10.8,8.65,5.8][rows]+'rem');
  piece.setAttribute('role','img');
  const parts=coords.slice(1).map(([a,b])=>'row '+(b-y+1)+', column '+(a-x+1));
  piece.setAttribute('aria-label',shapeNames[p.color]+' piece. Ring in row '+(1-y)+', column '+(1-x)+'. Other squares in '+parts.join(' and ')+'.');
  coords.forEach(([a,b],k)=>{
   const g=gem(p.color,k===0?'patch-ring':'');
   g.style.gridColumn=a-x+1;g.style.gridRow=b-y+1;piece.append(g)
  })
 }
 function draw(s,show=false){
  const el=surface('patch'),grid=create('patch-grid','div',el);
  grid.style.setProperty('--p-n',s.n);
  const used=occupied(s),current=s.pieces[s.placed];
  const shown=Array(s.n*s.n).fill(null);
  s.pieces.slice(0,show?s.total:s.placed).forEach((p,k)=>{
   p.cells.forEach((i,j)=>shown[i]={color:p.color,ring:show&&k>=s.placed&&j===0})
  });
  let ghosts=[];
  function reset(){
   for(const g of ghosts)g.remove();
   ghosts=[]
  }
  function hover(i){
   if(el.classList.contains('patch-moving'))return;
   reset();
   const target=footprint(s,i,used);
   for(const j of target){
    const ghost=gem(current.color,'patch-ghost'+(i===j?' patch-ring':''));
    ghost.setAttribute('aria-hidden','true');
    grid.children[j].append(ghost);ghosts.push(ghost)
   }
  }
  shown.forEach((v,i)=>{
   const active=(!show&&current&&!used.has(i))||s.phase==='preview';
   const b=create('patch-square',active?'button':'div',grid);
   if(active)b.dataset.play=i;
   else b.setAttribute('role','img');
   const where='Row '+(1+Math.floor(i/s.n))+', column '+(1+i%s.n);
   b.setAttribute('aria-label',where+(v?', '+shapeNames[v.color]+(v.ring?', ring':''):', empty'));
   if(v)b.append(gem(v.color,v.ring?'patch-ring':''));
   if(active&&!show){
    b.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')hover(i)});
    b.addEventListener('pointerleave',reset);
    b.addEventListener('focus',()=>{if(b.matches(':focus-visible'))hover(i)});
    b.addEventListener('blur',reset)
   }
  });
  stampTray(el,s,show);
  return el
 }
 async function animate(s,r){
  const el=board.firstElementChild,grid=el.querySelector('.patch-grid');
  el.classList.add('patch-moving');
  el.querySelectorAll('.patch-ghost').forEach(g=>g.remove());
  const i=r.fx.i,anchor=grid.children[i],p=s.pieces[s.placed];
  if(!r.good){
   const target=footprint(s,i,occupied(s));
   for(const j of target)grid.children[j].append(gem(p.color,'patch-ghost'));
   anchor.classList.add('patch-miss');
   await Promise.all([flash(anchor),wait(450)]);return
  }
  const tray=el.querySelector('.patch-sample');
  // Move the tiny sample into place, accounting for both grids' gaps.
  const path=p.cells.map((j,k)=>{
   const from=tray.children[k].getBoundingClientRect(),to=grid.children[j].getBoundingClientRect();
   return [from.left-to.left+(from.width-to.width)/2,from.top-to.top+(from.height-to.height)/2,from.width/to.width]
  });
  tray.parentElement.style.visibility='hidden';
  await Promise.all(p.cells.map((j,k)=>{
   const slot=grid.children[j],block=gem(p.color);
   slot.append(block);
   const [a,b,ratio]=path[k];
   return anim(block,[{transform:'translate('+a+'px,'+b+'px) scale('+ratio+')'},
    {transform:'scale(1.05)',offset:.79},{transform:'none'}],245,'ease-out')
  }));
  gain(anchor,r.fx.earned);flakes(anchor,p.color,4,.8);
  if(r.next.phase==='won'){
   chime(12,.04,.025);
   await Promise.all([...grid.querySelectorAll('.stone')].map(g=>
    anim(g,[{transform:'none'},{transform:'scale(.87)'},{transform:'none'}],220,'ease-in-out',g.parentElement.offsetLeft/3)))
  }
 }
 return {levels:plans.length,make,move,answer,draw,animate}
})();
