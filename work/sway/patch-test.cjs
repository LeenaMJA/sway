const fs=require('node:fs'),assert=require('node:assert/strict');
const Patch=Function(fs.readFileSync(__dirname+'/patch.js','utf8')+';return Patch')();
const stats={boards:0,placements:0,misses:0,minValid:Infinity};
const variants=[];
const count=512;
assert.equal(Patch.levels,16);
for(let l=0;l<Patch.levels;l++){
 const seen=new Set();
 for(let k=0;k<count;k++){
  const seed=Math.imul(k,0x9e3779b9)>>>0;
  const start=Patch.make(l,seed);
  assert.deepEqual(Patch.make(l,seed),start);
  const {pieces,n,total}=start,occupied=new Set();
  assert(n>=4&&n<=6);
  assert(total>=3&&total<=5);
  assert.equal(pieces.length,total);
  assert.equal(new Set(pieces.map(p=>p.color)).size,total);
  seen.add(JSON.stringify(pieces));
  stats.boards++;
  let s={...start,phase:'preview',hits:0};
  assert.equal(Patch.move(s,Patch.answer(s)),null);
  s.phase='recall';
  for(const [j,p] of pieces.entries()){
   for(const i of [null,undefined,-1,NaN,n*n,1.5,'3',...occupied])assert.equal(Patch.move(s,i),null);
   const point=p.cells[0];
   assert.equal(Patch.answer(s),point);
   assert.equal(s.placed,j);
   assert(p.color>=1&&p.color<=5);
   assert.equal(new Set(p.cells).size,p.cells.length);
   const component=[point];
   for(const a of component){
    for(const b of p.cells)if(Math.abs(Math.floor(a/n)-Math.floor(b/n))+Math.abs(a%n-b%n)===1&&!component.includes(b))component.push(b);
   }
   assert.equal(component.length,p.cells.length,'Piece connectivity');
   const fits=[];
   for(let cell=0;cell<n*n;cell++){
    const dx=cell%n-point%n,dy=Math.floor(cell/n)-Math.floor(point/n);
    if(p.cells.every(c=>c%n+dx>=0&&c%n+dx<n&&Math.floor(c/n)+dy>=0&&Math.floor(c/n)+dy<n&&!occupied.has(c+dx+n*dy)))fits.push(cell);
   }
   assert(fits.length>=3&&fits.includes(point));
   stats.minValid=Math.min(fits.length,stats.minValid);
   const miss=fits.find(i=>i!==point),prev=JSON.stringify(s);
   const bad=Patch.move(s,miss);
   assert(!bad.good);
   assert.equal(JSON.stringify(bad.next),prev);
   stats.misses++;
   const r=Patch.move(s,point);
   assert.equal(JSON.stringify(s),prev,'No mutation');
   assert(r.good);
   assert.equal(r.fx.i,point);
   s=JSON.parse(JSON.stringify(r.next));
   assert.equal(s.phase,j===total-1?'won':'recall');
   for(const c of p.cells){
    assert(Number.isInteger(c)&&c>=0&&c<n*n);
    assert(!occupied.has(c));
    occupied.add(c)
   }
   stats.placements++;
  }
  assert.equal(Patch.answer(s),null);
  assert.equal(Patch.move(s,0),null);
  assert.equal(s.placed,s.total)
 }
 variants.push(seen.size);
}
assert(Math.min(...variants)>count*.95);
console.log({...stats,minDistinctVariantsPerLevel:Math.min(...variants)});
