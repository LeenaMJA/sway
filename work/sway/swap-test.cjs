const fs=require('fs'),assert=require('node:assert/strict');
const Swap=Function(fs.readFileSync(__dirname+'/swap.js','utf8')+';return Swap')();
let hits=0,misses=0;
for(let level=0;level<Swap.levels;level++){
 const layouts=new Set();
 for(let seed=0;seed<500;seed++){
  let s={...Swap.make(level,seed),seed,level,phase:'recall'};
  layouts.add(s.live.join(''));
  let rounds=0;
  while(s.phase!=='won'){
   if(s.phase==='preview')s.phase='recall';
   let correct=[];
   for(let i=0;i<s.live.length;i++){
    const r=Swap.move(s,i);
    if(!r){assert(s.restored.includes(i)||s.picked===i);continue}
    const good=s.picked==null?s.original[i]!==s.live[i]:
     s.live[i]===s.original[s.picked]&&s.live[s.picked]===s.original[i];
    assert.equal(r.good,good);
    if(good)correct.push(i);
    else {assert.deepEqual(r.next,s);misses++}
   }
   assert(correct.includes(Swap.answer(s)));
   assert.equal(correct.length,s.picked===null?s.pairs.length*2:1);
   const r=Swap.move(s,correct[seed%correct.length]);
   if(r.fx.end)rounds++;
   s=JSON.parse(JSON.stringify(r.next));hits++
  }
  assert.deepEqual(s.original,s.live);assert.equal(rounds,3)
 }
 assert(layouts.size>490)
}
console.log('Passed',Swap.levels*500,'Swap levels with',hits,'hits,',misses,'misses and no ambiguous answers');
