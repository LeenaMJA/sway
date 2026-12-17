// Three short rounds per level. Unique unordered color pairs make every trade unambiguous.
const Swap=(()=>{
 const levels=[
  [3,3,1,1,1],[3,4,1,1,1],[3,4,1,1,2],[3,5,1,2,2],
  [3,4,2,2,2],[4,4,1,1,2],[4,5,1,2,2],[4,4,2,2,2],
  [4,5,2,2,3],[4,5,2,3,3],[4,5,3,3,3],[5,5,2,2,2],
  [5,5,2,2,3],[5,5,2,3,3],[5,5,3,3,3],[5,5,3,3,4]
 ];
 function make(level,seed,round=0){
  const [n,k,...counts]=levels[level];
  let x=(seed^Math.imul(round+1,0x9e3779b1)^Math.imul(level+1,0x1b873593))>>>0;
  x=Math.imul(x^(x>>>16),0x7feb352d);
  x=Math.imul(x^(x>>>15),0x846ca68b);
  x=(x^(x>>>16))>>>0;
  function shuffle(input){
   const out=input.slice();
   for(let i=out.length-1;i>0;i--){
    x=(Math.imul(x,1664525)+1013904223)>>>0;
    const j=Math.floor((i+1)*x/4294967296);
    [out[i],out[j]]=[out[j],out[i]]
   }
   return out
  }
  const colors=shuffle([1,2,3,4,5]).slice(0,k);
  const choices=shuffle(colors.flatMap((a,i)=>colors.slice(i+1).map(b=>[a,b])));
  const places=shuffle(Array.from({length:n*n},(_,i)=>i));
  const original=Array(n*n).fill(0),pairs=[];
  for(const [c,d] of choices.slice(0,counts[round])){
   const a=places.pop(),b=places.pop();
   original[a]=c;original[b]=d;pairs.push([a,b])
  }
  // Balance the palette so no single outlier gives away a changed location.
  const fill=[];
  for(let i=0;i<n*n;i++)fill.push(colors[i%k]);
  for(const c of original)if(c)fill.splice(fill.indexOf(c),1);
  for(const p of places)original[p]=fill.pop();
  const live=original.slice();
  for(const [a,b] of pairs)[live[a],live[b]]=[live[b],live[a]];
  return {n,round,original,live,pairs,restored:[],picked:null,counts}
 }
 function answer(s){
  if(s.phase==='won')return null;
  if(s.picked===null)return s.pairs[0][0];
  return s.pairs.find(p=>p.includes(s.picked)).find(i=>i!==s.picked)
 }
 function move(s,i){
  if(!s.live[i]||s.restored.includes(i)||s.picked===i)return null;
  const next={...s},fx={i};
  let good;
  if(s.picked===null){
   good=s.live[i]!==s.original[i];
   if(good)next.picked=i
  }else{
   good=answer(s)===i;
   if(good){
    const j=fx.from=s.picked;fx.bonus=60;
    next.live=s.live.slice();
    [next.live[i],next.live[j]]=[next.live[j],next.live[i]];
    next.restored=s.restored.concat(i,j);next.picked=null;
    next.pairs=s.pairs.filter(p=>!p.includes(i));
    if(!next.pairs.length){
     fx.end=true;
     if(s.round===s.counts.length-1)next.phase='won';
     else Object.assign(next,make(s.level,s.seed,s.round+1),{phase:'preview'})
    }
   }
  }
  return {good,next,fx}
 }
 const at=i=>board.querySelector('[data-play="'+i+'"]');
 function draw(s,show){
  const el=surface('trios swaps');
  el.style.setProperty('--n',s.n);
  (show?s.original:s.live).forEach((color,i)=>{
   const b=create('tile','button',create('cell','div',el));
   b.dataset.play=i;
   const done=s.restored.includes(i);
   b.classList.toggle('caught',done);b.classList.toggle('pair-pick',s.picked===i);
   b.setAttribute('aria-pressed',s.picked===i);
   b.setAttribute('aria-label',shapeNames[color]+', row '+(1+Math.floor(i/s.n))+', column '+(1+i%s.n)+(done?', restored':''));
   b.append(gem(color))
  });
 }
 async function cover(s){
  // Simultaneous full cover. Never show just the moving stones during a switch.
  for(const el of board.querySelectorAll('[data-play]')){
   const back=create('stone seal');back.innerHTML=skins.seal();el.replaceChildren(back);
   el.setAttribute('aria-label','Covered stone')
  }
  await wait(465)
 }
 async function animate(s,r){
  const {i,from,earned}=r.fx,b=at(i);
  if(!r.good){
   b.classList.add('missed');
   await Promise.all([wait(455),flash(b)]);return
  }
  if(from==null){
   b.classList.add('pair-pick');
   gain(b,earned);return
  }
  const a=at(from);
  const dx=b.parentElement.offsetLeft-a.parentElement.offsetLeft;
  const dy=b.parentElement.offsetTop-a.parentElement.offsetTop;
  const length=Math.hypot(dx,dy),w=a.offsetWidth;
  const curve=(el,sign)=>{
   el.classList.remove('pair-pick');el.style.zIndex='3';
   const midX=sign*(dx*.5-dy*w*.36/length),midY=sign*(dy*.5+dx*w*.36/length);
   return anim(el,[{transform:'none'},{transform:'translate('+midX+'px,'+midY+'px) scale(.77)'},{transform:'translate('+sign*dx+'px,'+sign*dy+'px)'}],380,'ease-in-out')
  };
  await Promise.all([curve(a,1),curve(b,-1)]);
  gain(a,earned);flakes(a,s.live[from],4);flakes(b,s.live[i],4);chime(12,0,.024);
  if(r.fx.end&&!motion.matches){
   notice.textContent='All back in place!';
   await wait(440)
  }
 }
 return {make,answer,move,draw,animate,cover,levels:levels.length}
})();
