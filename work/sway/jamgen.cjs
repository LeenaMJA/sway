const fs=require('node:fs');
let seed=3517;
const next=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed*n/4294967296)};
const pick=a=>a[next(a.length)];
function make(n,max,lv){
 let occ=new Map(),pieces=[];
 const shift=(i,d)=>{const j=i+d;return j>=0&&j<n*n&&(Math.abs(d)>1||Math.floor(i/n)===Math.floor(j/n))?j:-1};
 const pathOut=a=>{
   let d=a.at(-1)-a.at(-2),out=[];
   for(let p=shift(a.at(-1),d);p>=0;p=shift(p,d))out.push(p);
   return out
 };
 const free=()=>pieces.filter(b=>!b.out.some(i=>occ.has(i)));
 for(let r=0;r<n*n;r++){
  let best=null;
  const open=free();
  for(let z=0;z<95;z++){
    let head=next(n*n),d=pick([1,-1,n,-n]),behind=shift(head,-d);
    if(occ.has(head)||behind<0||occ.has(behind))continue;
    const a=[behind,head],out=pathOut(a);
    if(out.some(i=>occ.has(i)))continue;
    let turns=0;
    const len=2+next(max-1);
    while(a.length<len){
      let t=a[0],dirs=[1,-1,n,-n].filter(step=>{
       let k=shift(t,step);
       return k>=0&&!occ.has(k)&&!a.includes(k)&&!out.includes(k)&&!a.slice(1).some(e=>[1,-1,n,-n].some(dd=>shift(k,dd)===e))
      });
      if(!dirs.length)break;
      let dd=dirs.includes(-d)&&next(10)<6?-d:pick(dirs);
      if(dd!==-d)turns++;
      if(turns>(lv===0?0:lv<7?1:3))break;
      a.unshift(shift(t,dd));d=-dd
    }
    let blocks=open.filter(p=>p.out.some(i=>a.includes(i))).length;
    let score=blocks*(lv<4?1.6:5)+a.length*.83+out.length*.6+turns*.81+next(15)*.21;
    if(!best||best.score<score)best={a,out,score}
  }
  if(!best)break;
  const avoid=[];
  for(const i of best.a){
    for(const d of [1,-1,n,-n]){
     let c=occ.get(shift(i,d));if(c)avoid.push(c)
    }
  }
  const range=[1,2,3,4,5],least=Math.min(...range.map(c=>avoid.filter(v=>v===c).length));
  let c=pick(range.filter(c=>avoid.filter(v=>v===c).length===least));
  best.color=c;
  for(const i of best.a)occ.set(i,c);
  pieces.push(best)
 }
 let start=free().length,totalFree=0;
 for(let i=pieces.length-1;i>=0;i--){
  totalFree+=free().filter(b=>occ.has(b.a[0])).length;
  pieces[i].a.forEach(k=>occ.delete(k))
 }
 const holes=n*n-pieces.reduce((u,t)=>u+t.a.length,0);
 const mean=totalFree/pieces.length;
 return {n,pieces:pieces.map(p=>[p.color,...p.a]),score:holes*1.8+Math.abs(start-(lv<3?5:3))*1.5+Math.abs(mean-(lv<3?4:2.75))*4,mean,holes,start}
}
let all=[];
for(let l=0;l<18;l++){
 let n=[5,5,5,6,6,6,7,7,7,7,8,8,8,8,9,9,9,9][l], max=l<3?4:l<9?5:7;
 let best;
 for(let a=0;a<75;a++){let k=make(n,max,l);if(!best||best.score>k.score)best=k}
 console.log(l+1,n,best.pieces.length,best.holes,best.start,best.mean);
 all.push([n,best.pieces]);
}
fs.writeFileSync(__dirname+'/jamlevels.js','const jamBoards='+JSON.stringify(all)+';\n')
