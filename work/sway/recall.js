const shapeNames=['','flower','leaf','wave','sun','moon'];
const shapeSets=['','flowers','leaves','waves','suns','moons'];
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const tile=i=>board.querySelector('[data-tile="'+i+'"]');
const home=i=>board.querySelector('[data-home="'+i+'"]');
const symbol=name=>'<svg viewBox="0 0 60 60" aria-hidden="true">'+symbols[name]+'</svg>';
paths.eye='<path d="M1.5 12Q12-3 22.5 12 12 27 1.5 12Z"/><circle cx="12" cy="12" r="3.6"/>';
paths.shuffle='<path d="M3 6h2.5c5.8 0 7.2 12 13 12H21M3 18h2.5q3.3 0 5-3M14 8q2-2 4.5-2H21M18 3l3 3-3 3m0 6 3 3-3 3"/>';
paths.star='<path d="M12 2 15 8.3 22 9.4 16.8 14.3 18.1 21.3 12 18 5.9 21.3 7.2 14.3 2 9.4 9 8.3Z"/>';
paths.play='<path d="M6 4v16l13-8z" fill="currentColor"/>';
paths.spark='<path d="M13.5 3Q14 11 21 12 14 13 13.5 21 13 13 6 12 13 11 13.5 3" fill="currentColor"/><path d="M4 2v5M1.5 4.5h5"/>';

function setTile(el,c,view){
 const covered=view==='covered',i=+el.dataset.tile;
 el.className='tile '+view;
 const stone=covered?create('stone seal'):gem(c);
 if(covered)stone.innerHTML=skins.seal();
 el.setAttribute('aria-label',covered?'Hidden stone '+(i+1):shapeNames[c]+' '+(i+1)+(view==='caught'?', found':''));
 el.replaceChildren(stone)
}
function drawTrio(s,show){
 const el=surface('trios');
 el.style.setProperty('--n',s.n);
 s.board.forEach((c,i)=>{
  const base=create('cell','div',el);
  if(!c)return;
  const b=create('tile','button',base);b.dataset.tile=i;
  setTile(b,c,s.chosen.includes(i)?'caught':show?'open':'covered');
 });
 return el
}
async function closeTiles(){
 if(motion.matches)return drawTrio(state,false);
 const keys=[...board.querySelectorAll('.tile.open')];
 await Promise.all(keys.map((b,i)=>anim(b,[{transform:'none'},{transform:'scaleX(.03)'}],88,'ease-in',i*3)));
 drawTrio(state,false);
 await Promise.all([...board.querySelectorAll('.tile.covered')].map((b,i)=>anim(b,[{transform:'scaleX(.03)'},{transform:'none'}],105,'ease-out',i*3,'none')))
}
async function flipTile(s,i,right){
 const b=tile(i);
 await anim(b,[{transform:'none'},{transform:'scaleX(.05)'}],65,'ease-in',0,'none');
 setTile(b,s.board[i],right?'caught':'missed');
 await anim(b,[{transform:'scaleX(.05)'},{transform:'none'}],80,'ease-out',0,'none')
}
function flash(el){
 return anim(el,[{transform:'none'},{transform:'translateX(-1rem)'},{transform:'translateX(.9rem)'},{transform:'translateX(-.4rem)'},{transform:'none'}],260,'ease-out',0,'none')
}
function gain(el,n){
 if(!el||!n||motion.matches)return;
 const r=el.getBoundingClientRect(),pts=create('earned','b',$('particles'));
 pts.textContent='+'+n;
 Object.assign(pts.style,{left:(r.left+r.width/2)+'px',top:(r.top+r.height*.26)+'px'});
 anim(pts,[{transform:'translate(-50%,0) scale(.82)',opacity:.15},{transform:'translate(-50%,-3rem) scale(1)',opacity:1,offset:.26},{opacity:1,offset:.6},{transform:'translate(-50%,-9rem)',opacity:0}],610).then(()=>pts.remove())
}
async function burst(ids,values){
 await Promise.all(ids.map(i=>{
  const b=tile(i);
  flakes(b,values[i],9,1.2);
  return anim(b,[{transform:'scale(1)'},{transform:'scale(1.06)',filter:'brightness(1.16)',offset:.35},{transform:'scale(.15)',opacity:0}],240,'ease-in-out')
 }))
}
async function animateTrio(s,r){
 const {next,fx,good}=r,i=fx.i;
 await flipTile(s,i,good);
 if(!good){await Promise.all([wait(610),flash(tile(i))]);return}
 gain(tile(i),fx.earned);
 if(!fx.clear)return;
 chime(9,.03);chime(12,.13);
 notice.textContent=fx.sweep?'Last trio bonus!':'Trio! Watch the stones slide '+fx.dir+'.';
 await burst(fx.clear,s.board);
 for(const i of fx.clear)tile(i).style.visibility='hidden';
 await Promise.all(fx.moves.map(([a,b])=>{
  const left=tile(a).parentElement,other=left.parentElement.children[b];
  const dx=other.offsetLeft-left.offsetLeft,dy=other.offsetTop-left.offsetTop;
  return anim(tile(a),[{transform:'none'},{transform:'translate('+dx+'px,'+dy+'px)'}],490,'cubic-bezier(.4,.02,.2,1)')
 }));
 if(fx.sweep){
  drawTrio({...next,board:fx.sweep},true);
  if(!motion.matches)await wait(185);
  chime(16);await burst(fx.sweep.map((c,i)=>c?i:-1).filter(i=>i>=0),fx.sweep)
 }
}
function drawRoute(s,lit=null,step=0){
 drawUnwind(s,lit);
 if(s.phase==='recall'&&lit==null)board.firstElementChild.classList.add('hidden-route');
 if(lit==null||lit<0)return;
 const g=part(lit),p=s.parts[lit].path;
 const pos=p[0],x=(pos%s.n+.5)*100,y=(Math.floor(pos/s.n)+.5)*100;
 g.insertAdjacentHTML('beforeend','<g transform="translate('+x+' '+y+')" aria-hidden="true"><circle r="31" fill="var(--green)" stroke="#fffbec" stroke-width="4"/><text y="15" text-anchor="middle" fill="#fffcf0" font-size="44" font-weight="750">'+step+'</text></g>');
 g.setAttribute('aria-label','Step '+step+', '+g.getAttribute('aria-label'));
 g.setAttribute('aria-live','assertive')
}
async function animateRoute(s,r){
 const i=r.fx.i,g=part(i);
 if(!r.good){
  g.classList.add('wrong-route');
  await Promise.all([wait(470),flash(g)]);return
 }
 g.classList.add('leaving');gain(g,r.fx.earned);
 if(r.fx.direct)notice.textContent='Direction bonus! +40';
 await glide(s,i)
}
async function animateHomes(s,r){
 const {fx}=r;
 if(!r.good){
  drawHomes(s,false,fx.i);
  await Promise.all([wait(695),flash(home(fx.i))]);return
 }
 await landHome(s,fx.i);
 gain(home(fx.i),fx.earned);
 if(fx.full)chime(14,.1);
 if(fx.swap){
  drawHomes(fx.landed);
  notice.textContent='Watch the two tubes trade places.';
  chime(-3,0,.018);chime(4,.46,.024);
  await swapHomes(fx.landed,...fx.swap)
 }
}
