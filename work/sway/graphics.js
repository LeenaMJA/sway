const $=id=>document.getElementById(id), create=(cls,tag='div',parent)=>{const el=document.createElement(tag);el.className=cls;parent?.append(el);return el};
const board=$('board'),bar=document.querySelector('footer'),dialog=$('sheet');
const icon=(name,cls='')=>'<svg aria-hidden="true" viewBox="0 0 24 24" class="icon '+cls+'">'+paths[name]+'</svg>';
const paths={
 sound:'<path d="M11.5 4.7 6 9H3v6h3l5.5 4.3z" fill="currentColor"/><path d="M15.6 8.8a5 5 0 0 1 0 6.4M18.6 5.7a9 9 0 0 1 0 12.6"/>',
 mute:'<path d="M11.5 4.7 6 9H3v6h3l5.5 4.3z" fill="currentColor"/><path d="m16 9.5 5 5m0-5-5 5"/>',
 help:'<circle cx="12" cy="12" r="9.4"/><path d="M9 9.2c.5-4.4 7-3.1 6 .6-.4 1.9-3 1.3-3 4m0 3.2v.05"/>',
 undo:'<path d="m9 5-6 5.8 6 5.4M3.5 11h9c5.7 0 8 2.2 8 7.5"/>',
 reset:'<path d="M4 4v6h6M4 10a8.4 8.4 0 1 1 .8 6"/>',
 hint:'<path d="M9 17h6q0-2 2.1-4A7 7 0 1 0 7 13q2 2 2 4zM10 21h4m-2-4v-6m-2.4-1.6 2.4 2.4 2.4-2.4"/>',
 arrow:'<path d="M4 12h16m-7-7 7 7-7 7" stroke-width="2.2"/>',
 close:'<path d="m6 6 12 12M6 18 18 6"/>',
 check:'<path d="m4 13 5 5L20 6" stroke-width="2.5"/>',
 down:'<path d="m6 9 6 6 6-6" stroke-width="2.5"/>',
 Cascade:'<rect x="3" y="3" width="7.3" height="7.3" rx="2.55"/><rect x="3" y="13.7" width="7.3" height="7.3" rx="2.55"/><rect x="13.7" y="13.7" width="7.3" height="7.3" rx="2.55"/><path d="M17 2v9m-3-3 3 3 3-3"/>',
 Unwind:'<path d="M4 4h10c9 0 9 14 0 14H3m4-4-4 4 4 4M3 11h10"/>',
 Sort:'<path d="M5 4v14a3 3 0 0 0 6 0V4M14 4v14a3 3 0 0 0 6 0V4M4 4h8m1 0h8M5 12h6m3-3h6"/>'
};
$('help').innerHTML=icon('help');
const palette=[];
const symbols=[];
function colors(el,c){
 const p=palette[c];['--hi','--base','--dark','--mark'].forEach((k,i)=>el.style.setProperty(k,p[i]))
}
function gem(c,cls=''){
 const el=create('stone '+cls);
 if(c<0){el.classList.add('anchor');el.innerHTML='<i></i>';el.setAttribute('aria-label','Fixed stone');return el}
 colors(el,c);el.setAttribute('aria-label',palette[c][4]);el.innerHTML='<svg viewBox="0 0 60 60" aria-hidden="true">'+symbols[c]+'</svg>';return el
}
