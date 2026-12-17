// The same five silhouettes and board positions are used in both palettes.
const skins=(()=>{
 const pink=[null,
  ['#ffe1e8','#f9cfd8','#dc899b','#ac4d6d','rose'],
  ['#e5f2e8','#cfe8da','#83b49b','#407b65','mint'],
  ['#f0f8ff','#d4e6f8','#95bce1','#477db0','blue'],
  ['#fff5df','#ffe7b7','#dfad5c','#ba792b','honey'],
  ['#f1eaff','#e5dbf5','#b299da','#8162b2','lilac']];
 const aqua=[null,
  ['#ffeee7','#ffd8cf','#e0a393','#b16057','coral'],
  ['#e0f9ed','#bbeadd','#72bdac','#2a826f','mint'],
  ['#ebf9ff','#c9e8fb','#8bbcdc','#347aa6','blue'],
  ['#fff5db','#ffe7ae','#edb563','#aa732b','sunlight'],
  ['#f0eeff','#dcdffb','#9da5ee','#6569ae','periwinkle']];
 const svg=body=>'<svg viewBox="0 0 60 60" aria-hidden="true">'+body+'</svg>';
 const repeats=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
 const bow='<svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 84"><path d="M50 39 C36 20 23 8 13 14 C2 21 4 45 18 47 C27 49 40 43 50 39 C60 43 73 49 82 47 C96 45 98 21 87 14 C77 8 64 20 50 39 Z M49 40 C39 47 45 68 25 72 M51 40 C61 47 55 68 75 72" fill="none" stroke="currentColor" stroke-width="7.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
 const heart=svg('<path d="M30 51C23 44 6 35 6 21C6 8 21 3 30 15C39 3 54 8 54 21C54 35 37 44 30 51Z"/>');
 symbols.push('',
  repeats(5,i=>'<ellipse cx="30" cy="17" rx="10" ry="12.4" transform="rotate('+72*i+' 30 30)"/>')+'<circle cx="30" cy="30" r="6.8" fill="var(--base)"/>',
  '<path d="M26 41C12 42 5 32 5 17Q31 18 28 38C31 33 33 31 34 30C31 15 41 8 55 7Q55 32 37 33Q31 39 31 50Q29 55 26 51Z"/>',
  '<g fill="none" stroke="currentColor" stroke-width="5.5" stroke-linecap="round">'+[17,30,43].map(y=>'<path d="M7 '+y+'q7-6.7 15 0t15 0t15 0"/>').join('')+'</g>',
  '<circle cx="30" cy="30" r="12"/>'+repeats(8,i=>'<rect x="27.65" y="3" width="4.7" height="10.3" rx="2.35" transform="rotate('+45*i+' 30 30)"/>'),
  '<path d="M30 6C0 5-4 53 31 54Q48 54 55 36C34 46 16 23 30 6"/><path d="M45 6Q46 16 55 17Q46 18 45 28Q44 18 35 17Q44 16 45 6"/>');
 $('sprig').innerHTML=bow;
 function apply(look,redraw=false){
  const glass=look==='glass';
  document.documentElement.dataset.look=look;
  document.querySelector('meta[name="theme-color"]').content=glass?'#f3fbfa':'#fff8f8';
  for(const b of document.querySelectorAll('[data-skin]'))b.setAttribute('aria-pressed',b.dataset.skin===look);
  palette.splice(0,palette.length,...(glass?aqua:pink));
  if(redraw){
   try{localStorage.setItem('sway-look',look)}catch(e){}
   draw()
  }
 }
 for(const b of document.querySelectorAll('[data-skin]')){
  b.onclick=()=>{if(!busy&&!dialog.open&&document.documentElement.dataset.look!==b.dataset.skin)apply(b.dataset.skin,true)}
 }
 let stored;
 try{stored=localStorage.getItem('sway-look')}catch(e){}
 apply(stored==='glass'?'glass':'blush');
 return {seal:()=>heart}
})();
