// The labels stay in place while the tubes above them move. Only a revealed
// tube may put a color or its symbol in the DOM, including accessible names.
function drawHomes(s,show=false,wrong=-1){
 const el=surface('homes');
 const tray=create('home-tray','div',el);
 if(s.queue.length){
  create('home-label','span',tray).textContent='Now';
  const active=create('home-current','div',tray);
  active.append(gem(s.queue[0]));
  if(s.queue.length>1){
   create('home-label home-next','span',tray).textContent='Next';
   const queue=create('home-queue','div',tray);
   for(let k=1;k<4;k++){
    const slot=create('home-upcoming','div',queue);
    if(s.queue[k])slot.append(gem(s.queue[k]))
   }
  }
 }else{
  tray.innerHTML=icon('check')+' All sorted!'
 }
 const lane=create('home-lane','div',el);
 lane.style.setProperty('--home-width',({3:'25.5%',4:'21.4%',5:'17.9%'})[s.homes.length]);
 lane.style.setProperty('--home-gap',({3:'6%',4:'4%',5:'2.25%'})[s.homes.length]);
 s.homes.forEach((color,i)=>{
  const visible=show||wrong===i,full=s.fill[i]===s.cap;
  const anchor=create('home-position','div',lane);
  const vial=create('home-vial','button',anchor);
  vial.dataset.home=i;
  vial.type='button';
  vial.classList.toggle('show-home',visible);
  vial.classList.toggle('wrong-home',i===wrong);
  vial.classList.toggle('full-home',full);
  vial.setAttribute('aria-label','Tube '+(i+1)+', '+(visible?palette[color][4]:'hidden')+', '+s.fill[i]+' of '+s.cap+(full?', full':''));
  if(visible)colors(vial,color);
  const shell=create('home-well','div',vial);
  shell.setAttribute('aria-hidden','true');
  for(let k=0;k<s.cap;k++){
   const seat=create('home-seat','div',shell);
   if(k>=s.fill[i])continue;
   if(visible)seat.append(gem(color));
   else create('home-covered','span',seat)
  }
  const seal=create('home-seal','div',vial);
  seal.setAttribute('aria-hidden','true');
  if(visible)seal.append(gem(color));
  else if(full)seal.innerHTML=icon('check');
  else seal.textContent='?';
  const number=create('home-number','span',anchor);
  number.textContent=String(i+1);
  number.setAttribute('aria-hidden','true')
 });
 return el
}

async function landHome(s,i){
 const vial=board.querySelector('[data-home="'+i+'"]');
 const stone=board.querySelector('.home-current .stone');
 const seat=vial?.querySelectorAll('.home-seat')[s.fill[i]];
 if(!vial||!seat||!stone||motion.matches)return;
 const a=stone.getBoundingClientRect(),b=seat.getBoundingClientRect();
 const dx=(b.left+b.width/2-a.left-a.width/2)/a.width*100;
 const dy=(b.top+b.height/2-a.top-a.height/2)/a.height*100;
 const sx=b.width/a.width,sy=b.height/a.height;
 const finish=s.fill[i]+1===s.cap;
 const route=(x,y,u,v)=>'translate('+x+'%,'+y+'%) scale('+u+','+v+')';
 vial.classList.add('home-landing');
 await anim(stone,[
  {transform:'none'},
  {transform:route(dx,-5,sx,sx),offset:.44},
  {transform:route(dx,dy+3,sx*1.04,sy*.84),offset:.84},
  {transform:route(dx,dy,sx,sy)}
 ],310,'ease-in-out');
 if(finish)flakes(seat,s.homes[i],12,1.2);
 else flakes(seat,s.homes[i],4,.67)
}

async function swapHomes(s,i,j){
 if(i===j)return;
 const left=board.querySelector('[data-home="'+Math.min(i,j)+'"]');
 const right=board.querySelector('[data-home="'+Math.max(i,j)+'"]');
 const tray=board.querySelector('.home-tray');
 if(!left||!right||!tray)return;
 const delta=100*(right.getBoundingClientRect().left-left.getBoundingClientRect().left)/left.getBoundingClientRect().width;
 tray.classList.add('home-swapping');
 const callout=create('home-swap','div',tray);
 callout.setAttribute('role','status');
 callout.innerHTML='Swap <b>'+(Math.min(i,j)+1)+'</b><span>'+icon('arrow')+icon('arrow')+'</span><b>'+(Math.max(i,j)+1)+'</b>';
 const move=(vial,d)=>{
  vial.classList.add(d===1?'home-going-right':'home-going-left');
  const tag=create('home-marker','div',vial);
  tag.innerHTML=icon('arrow');
  const arc=(x,y,r)=>'translate('+d*delta*x+'%,'+d*y+'%) scale('+r+')';
  return anim(vial,[
   {transform:'none',offset:0},
   {transform:arc(0,-3,.98),offset:.18},
   {transform:arc(.5,-10,d===1?1.02:.9),offset:.56},
   {transform:arc(1,0,1),offset:.9},
   {transform:arc(1,0,1)}
  ],850,'ease-in-out')
 };
 await Promise.all([move(left,1),move(right,-1)]);
 if(motion.matches)await new Promise(done=>setTimeout(done,760))
}
