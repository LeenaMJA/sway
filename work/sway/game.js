const names=Object.keys(Memory.counts),storageKey='sway-memory-v2';
const readout=$('readout'),notice=$('notice'),pick=$('pick');
const save={sound:true,mode:'Cascade',levels:{},runs:{},best:{}};
function load(){
 try{
  const data=JSON.parse(localStorage.getItem(storageKey));
  if(!data)return;
  if(names.includes(data.mode))save.mode=data.mode;
  save.sound=data.sound!==false;
  for(const name of names){
   const n=Memory.counts[name],l=data.levels?.[name];
   if(Number.isInteger(l)&&l>=0&&l<n)save.levels[name]=l;
   for(let i=0;i<n;i++){
    const k=name+i,b=data.best?.[k],r=data.runs?.[k];
    if(Number.isSafeInteger(b?.points)&&[1,2,3].includes(b.stars))save.best[k]=b;
    if(r&&r.level===i&&r.mode===name&&Number.isInteger(r.seed)&&['won','preview','recall'].includes(r.phase))save.runs[k]=r
   }
  }
 }catch(e){}
}
function persist(){try{localStorage.setItem(storageKey,JSON.stringify(save))}catch(e){}}
load();
let mode,state,level,key,busy=false,watching=false,gesture=null,version=0;
const selector={Cascade:'[data-tile]',Unwind:'[data-part]',Sort:'[data-home]',Patch:'[data-play]',Echo:'[data-play]',Swap:'[data-play]'};
const locate=i=>extras[mode]?board.querySelector('[data-play="'+i+'"]'):mode==='Cascade'?tile(i):mode==='Unwind'?part(i):home(i);
const indexOfEl=el=>Number(el?.dataset?.tile??el?.dataset?.part??el?.dataset?.home??el?.dataset?.play);
function button(label,mark,action,cls='',visible=true){
 const b=create(cls,'button');b.innerHTML=(mark?icon(mark):'')+(visible?label:'');
 b.title=label;b.setAttribute('aria-label',label);b.onclick=action;return b
}
function record(next){
 state=save.runs[key]=next;
 if(state.phase==='won'){
  const best=save.best[key];
  save.best[key]={points:Math.max(best?.points||0,state.points),stars:Math.max(best?.stars||0,Memory.rating(state))}
 }
 persist()
}
function openLevel(name,index,reset=false,restore=false){
 if(busy&&!watching)return;
 version++;watching=busy=false;gesture=null;$('particles').replaceChildren();
 if(dialog.open)dialog.close();
 mode=save.mode=name;level=save.levels[mode]=index;key=mode+level;
 const old=save.runs[key];
 if(reset||!old||(!restore&&old.phase==='won'))record(Memory.make(mode,level,crypto.getRandomValues(new Uint32Array(1))[0]));
 else record(old);
 for(const m of $('modes').children)m.setAttribute('aria-pressed',m.dataset.mode===mode);
 pick.innerHTML='Level '+(level+1)+icon('down');
 board.setAttribute('aria-label',mode+' level '+(level+1));
 draw();
 if(state.phase==='won')winSheet()
}
function changeMode(name){
 if(mode===name||dialog.open)return;
 openLevel(name,save.levels[name]??0)
}
function fresh(){openLevel(mode,level,true)}
function meter(step=null){
 const s=state;
 pick.setAttribute('aria-label','Level '+(level+1)+'. Choose a level');
 if(s.phase==='preview'&&!s.hits&&!watching){
  const [intro,detail]={
   Cascade:[s.total*3+' stones',s.total+' trios'],
   Sort:[s.homes?.length+' tubes',s.total+' stones'],
   Unwind:[s.chunks?.length+' routes',s.par+' arrows'],
   Patch:[s.total+' pieces',s.n+' × '+s.n],
   Echo:[s.span+' at a time',s.total+' stones'],
   Swap:[s.counts?.length+' rounds',s.n+' × '+s.n]
  }[mode];
  const best=save.best[key];
  readout.innerHTML=best?'Best '+best.points+'<span></span>'+intro:intro+'<span></span>'+detail
 }else{
  readout.innerHTML='<b class="streak">'+icon('spark')+'Streak '+s.streak+'</b><span></span><b>'+s.points+' pts</b>'
 }
 bar.replaceChildren();
 if(watching||step!==null){
  const p=create('replay-meter','div',bar);
  if(mode==='Unwind'){
   const seq=Trail.chunk(s);
   p.textContent='Watch the route';dots(p,seq.sequence.length,step??seq.index)
  }else{p.innerHTML=icon('eye')+' Take a peek…'}
  return
 }
 if(s.phase==='preview'){
  const start=button(mode==='Unwind'?'Watch route':mode==='Swap'?'Mix tiles':'Hide & play','play',begin,'primary');
  start.id='start';
  if(mode==='Swap'&&s.hits){
   const tag=create('tracker','div',bar);tag.textContent='Round '+(s.round+1)+' of '+s.counts.length;bar.append(start)
  }else bar.append(button('Shuffle','shuffle',fresh,'shuffle'),start);
  return
 }
 if(s.phase==='won')return;
 const tracker=create('tracker','div',bar);
 if(mode==='Cascade'){
  const t=s.targets[0];
  tracker.innerHTML='<b>Find</b>';
  const slot=create('target','div',tracker);
  for(let j=0;j<3;j++){
   const e=gem(t,j<s.chosen.length?'found':'wanted');
   if(j<s.chosen.length)e.innerHTML=icon('check');
   slot.append(e)
  }
  const arrow=create('tilt','div',tracker);arrow.dataset.dir=s.falls[0];
  arrow.title='Stones will slide '+s.falls[0];arrow.innerHTML=icon('arrow')
 }else if(mode==='Unwind'){
  const seq=Trail.chunk(s);
  tracker.innerHTML='<b>Route '+(seq.number+1)+'</b>';dots(tracker,seq.sequence.length,seq.index)
 }else{
  const total=mode==='Swap'?s.counts[s.round]:s.total;
  const done=mode==='Swap'?total-s.pairs.length:s.hits;
  const label={Sort:'sorted',Patch:'placed',Echo:'recalled',Swap:'pairs'}[mode];
  tracker.innerHTML='<b>'+done+' / '+total+' '+label+'</b>';
  const track=create('progress','div',tracker);
  create('','i',track).style.width=100*done/total+'%'
 }
 const peek=button(mode==='Unwind'?'Replay':'Peek',mode==='Unwind'?'reset':'eye',assist,'peek');peek.id='peek';
 peek.title+=' · Resets your streak';
 bar.append(peek)
}
function dots(parent,n,count){
 const p=create('dots','div',parent);
 p.setAttribute('aria-label',count+' of '+n);
 for(let i=0;i<n;i++)create(i<count?'active':'','i',p)
}
function promptLine(){
 if(state.phase==='preview'){
  if(mode==='Cascade')return 'Remember the symbols and where they are.';
  if(mode==='Unwind')return 'Watch '+Trail.chunk(state).sequence.length+' ribbons light up. Repeat the order.';
  if(mode==='Patch')return 'Remember the ringed square on each piece.';
  if(mode==='Echo')return 'Remember the row from left to right.';
  if(mode==='Swap')return 'Remember the layout. '+(state.pairs.length===1?'One pair will swap.':state.pairs.length+' pairs will swap.');
  return 'Remember each color’s tube. They’ll swap places.'
 }
 if(state.phase==='won')return 'Board cleared!';
 if(mode==='Cascade'){
  const t=state.targets[0],n=3-state.chosen.length;
  return n===1?'Tap the last '+shapeNames[t]+' or swipe it to steer.':'Tap '+n+(n===2?' more ':' hidden ')+shapeSets[t]+'.'
 }
 if(mode==='Unwind'){
  const chunk=Trail.chunk(state);
  return chunk.index?'Swipe in the original direction for +40.':'Tap the ribbons in the order they lit up.'
 }
 if(mode==='Patch')return 'Tap where the ring on this piece belongs.';
 if(mode==='Echo')return state.incoming.length?'Match the first symbol. Remember what joins.':'Finish the row from left to right.';
 if(mode==='Swap')return state.picked===null?'Tap a tile that moved.':'Tap the tile it traded places with.';
 return 'Send the current stone to its hidden tube.'
}
function draw(message,focus){
 board.dataset.phase=state.phase;
 const show=state.phase!=='recall';
 if(mode==='Cascade')drawTrio(state,show);
 if(mode==='Unwind')drawRoute(state);
 if(mode==='Sort')drawHomes(state,show);
 if(extras[mode])extras[mode].draw(state,show);
 notice.textContent=message||promptLine();
 meter();
 if(focus!=null){
  const b=locate(focus)||board.querySelector(selector[mode]);
  b?.focus({preventScroll:true})
 }
}
async function watch(){
 const token=++version;
 watching=busy=true;
 const {sequence,index}=Trail.chunk(state);
 meter(index);
 board.dataset.phase='watch';
 notice.textContent='Remember the order and arrow directions.';
 await wait(380);
 for(let n=index;n<sequence.length;n++){
  if(token!==version)return;
  const i=sequence[n];
  drawRoute(state,i,n+1);meter(n+1);
  chime([0,4,7,9,12,16,19][n]);await wait(level<3?735:645);
  if(token!==version)return;
  if(n<sequence.length-1){drawRoute(state,-1);await wait(90)}
 }
 if(token!==version)return;
 record({...state,phase:'recall'});
 watching=busy=false;draw()
}
async function begin(){
 if(busy||dialog.open||state.phase!=='preview')return;
 if(mode==='Unwind')return watch();
 busy=true;chime(4);
 record({...state,phase:'recall'});
 try{
  if(mode==='Cascade')await closeTiles();
  else if(mode==='Swap')await Swap.cover(state);
  else if(extras[mode])await anim(board.firstElementChild,[{opacity:1},{opacity:.06}],140);
  else await Promise.all([...board.querySelectorAll('.home-seal')].map(b=>anim(b,[{transform:'none'},{transform:'scaleY(.04)'}],130)))
 }finally{busy=false;draw()}
}
async function assist(){
 if(busy||dialog.open||state.phase!=='recall')return;
 record({...state,assists:state.assists+1,streak:0});
 if(mode==='Unwind')return watch();
 busy=true;meter(0);
 notice.textContent=mode==='Swap'?'Here is the original layout.':mode==='Echo'?'Remember this row from left to right.':'Remember these spots. The board will hide again.';
 chime(0);
 if(extras[mode])extras[mode].draw(state,true);
 else if(mode==='Cascade')drawTrio(state,true);
 else drawHomes(state,true);
 await wait(extras[mode]?2000:mode==='Cascade'?1750:1500);
 try{if(mode==='Cascade')await closeTiles();if(mode==='Swap')await Swap.cover(state)}finally{busy=false;draw()}
}
async function play(i,swipe=null,keyFocus=false){
 if(busy||dialog.open||state.phase!=='recall')return;
 const s=state,r=Memory.take(s,i,swipe);
 if(!r)return;
 busy=true;
 record(r.next);
 if(r.good)chime([0,4,7,9,12,14,16,19][(state.streak-1)%8],0,.028);
 else{
  chime(-7,0,.02);
  if(mode==='Patch')notice.textContent='Try a different square for the ring.';
  else if(mode==='Echo')notice.textContent='Try again. The line stayed still.';
  else if(mode==='Swap')notice.textContent=s.picked===null?'That tile stayed put.':'Try a different partner.';
  else notice.textContent=mode==='Unwind'?'Try that step again.':mode==='Cascade'?'That’s a '+shapeNames[s.board[i]]+'. Remember this spot.':'That tube holds '+shapeSets[s.homes[i]]+'. Try again.'
 }
 try{
  if(mode==='Cascade')await animateTrio(s,r);
  if(mode==='Unwind')await animateRoute(s,r);
  if(mode==='Sort')await animateHomes(s,r);
  if(extras[mode])await extras[mode].animate(s,r)
 }finally{
  busy=false;
  const msg=r.fx.swap?'Tubes '+(r.fx.swap[0]+1)+' and '+(r.fx.swap[1]+1)+' traded places.':null;
  draw(msg,keyFocus?i:null);
  if(state.phase==='won'){
   [4,7,12,16].forEach((k,i)=>chime(k,i*.083,.028));winSheet()
  }else if(state.phase==='preview'&&mode==='Unwind'){
   await watch()
  }
 }
}
function sheet(heading){
 if(dialog.open)dialog.close();
 dialog.replaceChildren();
 const title=create('dialogtitle','div',dialog);
 create('','h2',title).textContent=heading;title.firstChild.id='heading';
 title.append(button('Close','close',()=>dialog.close(),'circle',false))
}
function levelsSheet(){
 if(busy)return;
 sheet(mode+' levels');
 const grid=create('levelgrid','div',dialog);
 for(let i=0;i<Memory.counts[mode];i++){
  const best=save.best[mode+i],b=button(String(i+1),'',()=>openLevel(mode,i),(i===level?'current ':'')+(best?'done':''));
  const title='Level '+(i+1)+(best?', '+best.stars+' stars, best '+best.points+' points':'');
  b.title=title;b.setAttribute('aria-label',title);
  if(best)b.innerHTML+=best.stars===3?icon('star','star'):icon('check');grid.append(b)
 }
 dialog.append(button('Shuffle level '+(level+1),'shuffle',fresh,'minor'));
 dialog.showModal()
}
function winSheet(){
 if(dialog.open)dialog.close();
 dialog.replaceChildren();
 const count=Memory.counts[mode],rating=Memory.rating(state),stars=create('stars','div',dialog);
 for(let i=0;i<3;i++)stars.innerHTML+=icon('star',i<rating?'lit':'');
 stars.setAttribute('aria-label',rating+' of 3 stars');
 const h=create('','h2',dialog);h.id='heading';
 h.textContent=rating===3?'Perfect recall!':'Level '+(level+1)+' clear!';
 const p=create('wintext','div',dialog);
 const attempts=state.hits+state.misses;
 p.innerHTML='<strong>'+state.points+' pts</strong> &nbsp;·&nbsp; Best '+save.best[key].points+
 '<br>'+state.hits+' of '+attempts+' right &nbsp;·&nbsp; '+state.peak+' in a row<br>'+state.assists+' '+(mode==='Unwind'?'replay':'peek')+(state.assists===1?'':'s');
 const unplayed=Array.from({length:count},(_,i)=>i).filter(i=>!save.best[mode+i]);
 const next=unplayed.find(i=>i>level)??unplayed[0],other=names[(names.indexOf(mode)+1)%names.length];
 const main=next==null?button('Try '+other,'',()=>openLevel(other,save.levels[other]??0),'primary'):button('Next level','',()=>openLevel(mode,next),'primary');
 main.innerHTML+=icon('arrow');dialog.append(main);
 const actions=create('actions','div',dialog);
 actions.append(button('Remix','shuffle',fresh,'minor'),button('Levels','',levelsSheet,'minor'));
 dialog.showModal()
}
function helpSheet(){
 if(busy)return;
 sheet('How to play');
 const details=create('rules','div',dialog);
 const rules={
  Cascade:'Study the stones, then hide them. Tap the three matching symbols shown below the board. The rest slide in the direction of the arrow. Swipe the third stone to choose a different direction. The final trio clears itself.',
  Unwind:'Watch the glowing ribbons. When the arrowheads disappear, tap the ribbons in the same order. Swipe a ribbon in its original direction for 40 extra points. Each route unlocks the next one.',
  Patch:'Remember the ringed square on each piece. After the pattern disappears, tap where the ring on the piece below the grid belongs. The whole piece will snap into place.',
  Echo:'Remember the row from left to right. Use the keys below to name the first hidden symbol. Each match moves the line left. The symbol marked “Joining” slips in at the end. Remember it for later.',
  Swap:'Study the board, then tap Mix tiles. After the blink, tap a tile that moved, then its partner to switch them back. Restore every pair in three rounds. A peek shows the original layout.',
  Sort:'Remember the symbol on each tube. After the covers close, tap the tube that matches the “Now” stone. Watch for swaps. Each tube takes its hidden symbol with it.'
 };
 details.innerHTML='<h3>'+mode+'</h3><p>'+rules[mode]+'</p>'+
 '<h3>Build a streak</h3><p>Your streak increases the points you earn per hit, up to 150. A miss, peek or replay resets the streak. Finish without any of those for three stars. Tap the level number to change boards or shuffle.</p>'+
 '<details><summary>Behind the games</summary><p>Cascade and Sort ask you to remember which symbol was where. Unwind asks you to recall a sequence of places. Patch asks you to reconstruct a pattern, Echo to keep updating a sequence, and Swap to spot changes after a short break.</p><p>Sway itself hasn’t been tested. Gains in a game may not carry over to daily life.</p><p>Visual binding · PMC5394900<br>Spatial recall · PMID 11065330<br>Pattern recall · PMID 10509840<br>Sequence updating · PMID 31855001<br>Change detection · PMID 17154783<br>Training review · PMID 39590641</p></details>';
 dialog.showModal()
}
dialog.addEventListener('click',e=>{
 if(e.target!==dialog)return;
 const r=dialog.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()
});
dialog.addEventListener('close',()=>{if(!dialog.open&&state.phase==='won')fresh()});
for(const name of names){
 const b=button(name,'',()=>changeMode(name));b.dataset.mode=name;$('modes').append(b)
}
function soundIcon(){
 const b=$('sound');b.innerHTML=icon(save.sound?'sound':'mute');b.title=save.sound?'Mute sound':'Enable sound';b.setAttribute('aria-label',b.title)
}
$('sound').onclick=()=>{save.sound=!save.sound;persist();soundIcon();if(save.sound){wake();chime(4)}};
$('help').onclick=helpSheet;pick.onclick=levelsSheet;
window.addEventListener('pointerdown',wake,{passive:true});
function dir(x,y){return Math.abs(x)>Math.abs(y)?x<0?'left':'right':y<0?'up':'down'}
board.addEventListener('pointerdown',e=>{
 const el=e.target.closest(selector[mode]);
 if(!el||!e.isPrimary||e.button!==0||busy||mode==='Sort'||extras[mode])return;
 gesture={x:e.clientX,y:e.clientY,i:indexOfEl(el),pointer:e.pointerId};
 el.setPointerCapture(e.pointerId)
});
board.addEventListener('pointerup',e=>{
 if(!gesture||gesture.pointer!==e.pointerId)return;
 const {x,y,i}=gesture;gesture=null;
 const dx=e.clientX-x,dy=e.clientY-y;
 if(Math.max(Math.abs(dx),Math.abs(dy))>board.clientWidth*.055)play(i,dir(dx,dy))
});
board.addEventListener('pointercancel',()=>{gesture=null});
window.addEventListener('swayblur',()=>{gesture=null});
board.addEventListener('click',e=>{
 const el=e.target.closest(selector[mode]);
 if(!el||busy)return;
 if(state.phase==='preview')begin();
 else play(indexOfEl(el),null,e.detail===0)
});
window.addEventListener('keydown',e=>{
 if(dialog.open||busy||e.ctrlKey||e.metaKey||e.altKey||e.repeat)return;
 const k=e.key.toLowerCase();wake();
 if(k==='h')assist();
 if(state.phase==='preview'&&[' ','enter'].includes(k)&&!e.target.closest('button,[data-part]')){
  e.preventDefault();begin();return
 }
 const i=indexOfEl(e.target);
 if(mode==='Unwind'&&Number.isInteger(i)&&(k===' '||k==='enter')){
  e.preventDefault();if(state.phase==='preview')begin();else play(i,null,true)
 }
 if(state.phase!=='recall')return;
 if(mode==='Sort'&&/^[1-5]$/.test(k))play(+k-1,null,true);
 if(mode==='Echo'&&/^[1-5]$/.test(k))play(+k,null,true);
 if(mode==='Cascade'&&state.n===3&&/^[1-9]$/.test(k))play(+k-1,null,true);
 const direction={arrowleft:'left',arrowright:'right',arrowup:'up',arrowdown:'down'}[k];
 if(Number.isInteger(i)&&direction&&(mode==='Patch'||mode==='Swap')){
  e.preventDefault();
  const dx=direction==='left'?-1:direction==='right'?1:0,dy=direction==='up'?-1:direction==='down'?1:0;
  let x=i%state.n+dx,y=Math.floor(i/state.n)+dy;
  while(x>=0&&y>=0&&x<state.n&&y<state.n){
   const b=locate(y*state.n+x);
   if(b){b.focus({preventScroll:true});break}
   x+=dx;y+=dy
  }
  return
 }
 if(Number.isInteger(i)&&direction&&!extras[mode]&&mode!=='Sort'){e.preventDefault();play(i,direction,true)}
});
soundIcon();
openLevel(save.mode,save.levels[save.mode]??0,false,true)
