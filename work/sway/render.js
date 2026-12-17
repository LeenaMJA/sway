const motion=matchMedia('(prefers-reduced-motion:reduce)');
let audioCtx;
function wake(){
 if(!save.sound)return;
 try {
  const Engine=window.AudioContext||window.webkitAudioContext;
  if(!Engine)return;
  if(!audioCtx)audioCtx=new Engine();
  if(audioCtx.state==='suspended')audioCtx.resume().catch(()=>{});
 } catch(e){}
}
function chime(key=0,delay=0,gain=.038){
 if(!save.sound||!audioCtx||audioCtx.state!=='running')return;
 const t=audioCtx.currentTime+delay, hz=293.665*2**(key/12);
 for(const [partial,level] of [[1,1],[2,.11]]){
  const o=audioCtx.createOscillator(),a=audioCtx.createGain();
  o.frequency.value=hz*partial;
  a.gain.setValueAtTime(.0001,t);
  a.gain.exponentialRampToValueAtTime(gain*level,t+.012);
  a.gain.exponentialRampToValueAtTime(.0001,t+.5/partial);
  o.connect(a);a.connect(audioCtx.destination);
  o.start(t);o.stop(t+.6)
 }
}
function anim(el,frames,duration,easing='ease-out',delay=0,fill='both'){
 // WebKit pauses its animation clock when another window covers the game.
 if(motion.matches||document.hidden||!el?.animate)return Promise.resolve();
 return el.animate(frames,{duration,delay,easing,fill}).finished.catch(()=>{})
}
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden)return;
 for(const a of document.getAnimations()){
  if(a.playState==='running'&&Number.isFinite(a.effect?.getComputedTiming().endTime))a.finish()
 }
});
function flakes(el,color,n=5,range=1){
 if(motion.matches)return;
 const a=el.getBoundingClientRect(),d=board.clientWidth*.11;
 n=Math.min(4,n);
 for(let i=0;i<n;i++){
  const petal=create('spark','i',$('particles'));
  const angle=(Math.random()+i)*Math.PI*2/n,len=d*(.3+.5*Math.random())*range;
  const dx=len*Math.cos(angle),dy=len*Math.sin(angle);
  Object.assign(petal.style,{background:i%2?palette[color][2]:palette[color][1],width:(d*(.06+.09*Math.random()))+'px',left:(a.left+a.width*.5)+'px',top:(a.top+a.height*.5)+'px'});
  anim(petal,[{transform:'scale(.25)',opacity:0},{opacity:1,offset:.14},{transform:'translate('+dx+'px,'+dy+'px) rotate(165deg)',opacity:1,offset:.58},{transform:'translate('+dx*1.23+'px,'+(dy*1.15+d*.3)+'px) rotate(220deg) scale(.1)',opacity:0}],370+Math.random()*150).then(()=>petal.remove())
 }
}
function surface(cls){
 const el=create('surface '+cls);
 board.replaceChildren(el);
 return el
}
function drawUnwind(s,lit){
 const el=surface('unwind'),w=s.n*100;
 const xy=i=>[(i%s.n+.5)*100,(Math.floor(i/s.n)+.5)*100];
 let out='<svg viewBox="0 0 '+w+' '+w+'" xmlns="http://www.w3.org/2000/svg">';
 for(let i=0;i<s.n*s.n;i++){
  const [x,y]=xy(i);out+='<circle cx="'+x+'" cy="'+y+'" r="5" fill="var(--pin)"/>'
 }
 s.parts.forEach((p,i)=>{
  if(!p)return;
  const {dx,dy}=Unwind.ray(s,i),{color,path}=p;
  const d='M'+path.map(k=>xy(k).join(' ')).join(' L');
  const [x,y]=xy(path.at(-1)),[tx,ty]=xy(path[0]),rotation=dx===1?0:dx===-1?180:dy===1?90:-90;
  const dir=dx===1?'right':dx===-1?'left':dy===1?'down':'up';
  const first=Math.min(...path);
  const label='Ribbon '+(i+1)+', '+palette[color][4]+', '+(s.phase==='recall'&&lit==null?'':dir+', ')+'near row '+(Math.floor(first/s.n)+1)+', column '+(first%s.n+1);
  out+='<g class="ribbon '+(lit===i?'highlight':lit!=null?'dim':'')+'" data-part="'+i+'" tabindex="0" role="button" aria-label="'+label+'">'+
    '<g fill="none" stroke-linecap="round" stroke-linejoin="round">'+
    '<path class="route body" d="'+d+'" stroke="var(--base)" stroke-width="76"/>'+
    '</g><circle class="tail" cx="'+tx+'" cy="'+ty+'" r="8.6" fill="var(--mark)" opacity=".41"/>'+
    '<g class="tip"><path d="M-11-19 9 0-11 19" transform="translate('+x+' '+y+')rotate('+rotation+')" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="10" stroke="var(--mark)"/></g></g>'
 });
 el.innerHTML=out+'</svg>';
 for(const g of el.querySelectorAll('.ribbon'))colors(g,s.parts[+g.dataset.part].color)
}
const part=i=>board.querySelector('[data-part="'+i+'"]');
async function glide(s,i){
 const g=part(i),{dx,dy,dist}=Unwind.ray(s,i);
 chime([0,2,4,7,9][s.parts[i].color-1]);
 if(motion.matches)return;
 const len=100*(s.parts[i].path.length-1), travel=len+dist*100;
 const duration=Math.min(560,220+travel*.32);
 const runs=[];
 for(const path of g.querySelectorAll('.route')){
  path.setAttribute('d',path.getAttribute('d')+' l'+dx*travel+' '+dy*travel);
  path.setAttribute('stroke-dasharray',len+' '+(4*travel));
  runs.push(anim(path,[{strokeDashoffset:'0px'},{strokeDashoffset:-travel+'px'}],duration,'ease-in'))
 }
 g.querySelector('.tail').remove();
 runs.push(anim(g.querySelector('.tip'),[{transform:'translate(0,0)'},{transform:'translate('+dx*travel+'px,'+dy*travel+'px)'}],duration,'ease-in'));
 await Promise.all(runs)
}
