const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const Echo=Function(fs.readFileSync(path.join(__dirname,'echo.js'),'utf8')+'\nreturn Echo;')();
const copy=x=>JSON.parse(JSON.stringify(x));
let runs=0,hits=0,misses=0;
assert.equal(Echo.levels,16);
for (const level of [-1,16,10.4,'2',null])assert.throws(()=>Echo.make(level,0));
for(let level=0;level<Echo.levels;level++){
 const variants=new Set();
 for(let seed=0;seed<256;seed++){
  const init=Echo.make(level,seed);
  assert.deepEqual(init,Echo.make(level,seed));
  assert.equal(init.line.length,init.span);
  assert.ok(init.span>=3&&init.span<=7);
  const {span,choices,total}=init;
  assert.ok([4,5].includes(choices));
  assert.ok(total>span);
  assert.equal(init.line.length+init.incoming.length,total);
  const stream=init.line.concat(init.incoming);
  assert.equal(new Set(stream.slice(0,3)).size,3);
  assert.ok(stream.every((v,i)=>Number.isInteger(v)&&v>0&&v<=choices&&v!==stream[i-1]));
  variants.add(stream.join(''));
  let s={mode:'Echo',level,seed,phase:'preview',hits:0,points:0,...init};
  assert.equal(Echo.move(s,stream[0]),null);
  s.phase='recall';
  for(let k=0;k<total;k++){
   assert.equal(s.phase,'recall');
   if(k%3===1)s=copy(s);
   const before=copy(s);
   assert.deepEqual(s.line,stream.slice(k,k+span));
   assert.deepEqual(s.incoming,stream.slice(k+span));
   const target=stream[k];
   assert.equal(Echo.answer(s),target);
   for(const bad of [-1,0,'1',NaN,undefined,choices+1,3.5])assert.equal(Echo.move(s,bad),null);
   for(let i=1;i<=choices;i++){
    if(i===target)continue;
    const result=Echo.move(s,i);
    assert.equal(result.good,false);
    assert.deepEqual(result.next,before);
    misses++
   }
   const result=Echo.move(s,target);
   assert.equal(result.good,true);assert.equal(result.fx.i,target);
   assert.deepEqual(s,before);
   assert.equal(result.next.hits,k);
   assert.equal(result.next.phase,k===total-1?'won':'recall');
   s={...result.next,hits:k+1};
   hits++
  }
  assert.equal(Echo.answer(s),null);assert.equal(Echo.move(s,1),null);
  assert.equal(s.line.length+s.incoming.length,0);runs++
 }
 console.log('Level',level+1,variants.size,'layouts');
 assert.ok(variants.size>150)
}
console.log({runs,hits,misses})
