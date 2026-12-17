// Echo retains a fixed-size row until the supply runs out. Only a correct
// guess changes the row. The new symbol waits in view until the player acts.
const Echo=(()=>{
 const spans=[3,3,3,4,4,4,4,5,5,5,6,6,6,7,7,7];
 const lengths=[8,10,12,10,12,14,16,13,16,18,16,18,20,18,21,24];
 function make(level,seed){
  if(!Number.isInteger(level)||level<0||level>=spans.length)throw Error('Unknown Echo level');
  const span=spans[level],total=lengths[level],choices=level<2?4:5;
  let r=(seed^Math.imul(level+7,0x9e3779b9))>>>0;
  function pick(n){
   r=(r+0x6d2b79f5)>>>0;
   let v=Math.imul(r^(r>>>15),r|1);
   v^=v+Math.imul(v^(v>>>7),v|61);
   return Math.floor(((v^(v>>>14))>>>0)/4294967296*n)
  }
  const stream=[];
  for(let k=0;k<total;k++){
   const options=[];
   for(let c=1;c<=choices;c++){
    // Give the player three distinct stones to learn first and avoid
    // immediately repeated guesses or predictable two-symbol loops.
    if(c===stream[k-1]||((k<3||stream[k-3]===stream[k-1])&&c===stream[k-2]))continue;
    if(level<3&&c===stream[k-span])continue;
    options.push(c)
   }
   stream.push(options[pick(options.length)])
  }
  return {span,total,choices,line:stream.slice(0,span),incoming:stream.slice(span)}
 }
 function answer(s){return s.line[0]??null}
 function move(s,i){
  if(s.phase!=='recall'||!s.line.length||!Number.isInteger(i)||i<1||i>s.choices)return null;
  const good=i===answer(s),next={...s},fx={i};
  if(good){
   next.line=s.line.slice(1);
   if(s.incoming.length){
    next.line.push(s.incoming[0]);
    next.incoming=s.incoming.slice(1)
   }
   if(!next.line.length){next.phase='won';fx.bonus=60}
  }
  return {next,good,fx}
 }
 function hidden(){
  const stone=create('stone echo-cover');
  stone.innerHTML=skins.seal();
  stone.setAttribute('aria-label','Hidden stone');
  return stone
 }
 function draw(s,show){
  const root=surface('echo');
  const track=create('echo-track','div',root);
  track.style.setProperty('--span',s.span);
  const ready=s.phase==='preview';
  const full=s.incoming.length>0;
  for(let j=0;j<s.span;j++){
   const slot=create('echo-slot','div',track);
   if(j<s.line.length){
    const c=s.line[j];
    const stone=show?gem(c):hidden();
    if(show)stone.setAttribute('aria-label',shapeNames[c]);
    slot.append(stone)
   }else slot.classList.add('echo-empty');
   if(!j){
    const cue=create('echo-cue','div',slot);
    cue.innerHTML=(show?'First':'Recall')+icon('arrow')
   }
   if(j===s.span-1&&ready){
    const last=create('echo-cue','div',slot);
    last.innerHTML='Last'+icon('arrow')
   }
   if(j===s.span-1&&!ready&&full){
    const entry=create('echo-entry','div',slot);
    const chip=gem(s.incoming[0]);
    chip.setAttribute('aria-label',shapeNames[s.incoming[0]]);
    create('echo-joining','span',entry).textContent='Joining';
    entry.append(chip);
    entry.insertAdjacentHTML('beforeend',icon('arrow'))
   }
  }
  const pad=create('echo-pad','div',root);
  pad.setAttribute('role','group');
  pad.setAttribute('aria-label','Answer keys');
  for(let i=1;i<=s.choices;i++){
   const b=create('echo-key','button',pad);
   b.dataset.play=i;
   b.setAttribute('aria-label',shapeNames[i]+', key '+i);
   b.append(gem(i));
   const num=create('echo-num','span',b);
   num.textContent=i
  }
  return root
 }
 async function animate(s,r){
  const src=board.querySelector('.echo-key[data-play="'+r.fx.i+'"]');
  if(!r.good){
   src.classList.add('echo-wrong');
   await Promise.all([flash(src),wait(345)]);return
  }
  const slots=[...board.querySelectorAll('.echo-slot')];
  const first=slots[0].firstElementChild,reveal=gem(r.fx.i);
  first.replaceWith(reveal);
  gain(reveal,r.fx.earned);
  if(motion.matches||document.hidden)return;
  const rect=slots[0].getBoundingClientRect(),step=100*(slots[1].getBoundingClientRect().left-rect.left)/rect.width;
  const jobs=[anim(reveal,[{transform:'scale(.8)'},{transform:'scale(1.04)',offset:.28},{transform:'translateX(-45%) scale(.38)',opacity:0}],280)];
  flakes(reveal,r.fx.i,4,.68);
  for(let j=1;j<s.line.length;j++){
   const piece=slots[j].firstElementChild;
   jobs.push(anim(piece,[{transform:'none'},{transform:'translateX(-'+step+'%)'}],235,'ease-in-out',94))
  }
  const entry=board.querySelector('.echo-entry .stone');
  if(entry){
   const a=entry.getBoundingClientRect(),b=slots.at(-1).getBoundingClientRect();
   const dy=(b.top+b.height/2-a.top-a.height/2)/a.height*100;
   jobs.push(anim(entry,[
    {transform:'none'},
    {transform:'translateY('+dy+'%) scale('+b.width/a.width+')',offset:.8},
    {transform:'translateY('+dy+'%) scale(0,'+b.width/a.width+')'}
   ],285,'ease-in-out',65))
  }
  await Promise.all(jobs)
 }
 return {make,move,draw,animate,answer,levels:spans.length}
})();
