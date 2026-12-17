'use strict';
// No browser or RNG dependencies. Resolve lanes against a separate occupancy grid,
// then visit every reachable set of remaining paths and replay seeded click traces.
const assert=require('node:assert/strict'),fs=require('node:fs');
const text=f=>fs.readFileSync(__dirname+'/'+f,'utf8');
const U=Function(text('jamlevels.js')+'\n'+text('unwind.js')+'\nreturn Unwind')();
const stats={boards:0,paths:0,cells:0,positions:0,legal:0,blocked:0,randomWins:0,randomTaps:0};
const unique=new Set();
let seed=23983;
function random(n){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed*n/4294967296)}
function checkGeometry(s){
  const used=new Set();
  assert.equal(s.par,s.parts.length);
  assert.ok(s.n>=5&&s.n<=9);
  for(const p of s.parts){
    assert.ok(p.color>=1&&p.color<=5&&Number.isInteger(p.color));
    assert.ok(p.path.length>=2);
    for(let k=0;k<p.path.length;k++){
      const i=p.path[k];
      assert.ok(Number.isInteger(i)&&i>=0&&i<s.n*s.n);
      assert.ok(!used.has(i),'Overlapping tile '+i+' in board '+(s.level+1));
      used.add(i);
      if(k){
        const j=p.path[k-1];
        const norm=Math.abs(i%s.n-j%s.n)+Math.abs(Math.floor(i/s.n)-Math.floor(j/s.n));
        assert.equal(norm,1);
      }
    }
    Object.freeze(p.path);Object.freeze(p);
  }
  stats.cells+=used.size;
  stats.paths+=s.parts.length;
  return used.size;
}
function independent(s){
  const grid=Array(s.n*s.n).fill(-1);
  s.parts.forEach((p,i)=>{if(p)for(const tile of p.path)grid[tile]=i});
  return s.parts.map((p,i)=>{
    if(!p)return null;
    const head=p.path.at(-1),neck=p.path.at(-2),n=s.n;
    const dx=head%n-neck%n,dy=Math.floor(head/n)-Math.floor(neck/n);
    const length=dx===1?n-1-head%n:dx===-1?head%n:dy===1?n-1-Math.floor(head/n):Math.floor(head/n);
    const scan=Array.from({length},(_,i)=>head+(i+1)*(dx+n*dy));
    assert.ok(scan.every(c=>grid[c]!==i),'A path blocks its own exit');
    const first=scan.findIndex(c=>grid[c]!==-1);
    return {dx,dy,scan,blocker:first<0?-1:grid[scan[first]],dist:first<0?length+1:first+1};
  });
}
function exhaustive(root){
  const visited=new Map();
  function visit(s){
    const mask=s.parts.reduce((a,p,i)=>p?a|(1<<i):a,0);
    if(visited.has(mask))return visited.get(mask);
    const ref=independent(s),open=[];
    visited.set(mask,open);
    assert.equal(s.won,mask===0);
    Object.freeze(s.parts);Object.freeze(s);
    const h=U.hint(s);
    const counts=s.parts.map((_,i)=>ref.filter(ray=>ray?.blocker===i).length);
    const legal=[];
    for(let i=0;i<s.parts.length;i++){
      const r=ref[i],entry=U.move(s,i);
      if(r)assert.deepEqual(U.ray(s,i),r);
      if(!r||r.blocker!==-1){
        assert.equal(entry,null);
        if(r)stats.blocked++;
        continue;
      }
      stats.legal++;open.push(i);
      const t=entry.state;
      assert.equal(t.n,s.n);assert.equal(t.level,s.level);assert.equal(t.par,s.par);
      assert.deepEqual(t.parts,s.parts.map((p,j)=>i===j?null:p));
      assert.equal(t.won,mask===(1<<i));
      legal.push(t);
    }
    if(!mask)assert.equal(h,null);
    else {
      assert.ok(open.length,'Dead end on board '+(root.level+1));
      assert.ok(open.includes(h),'Hint points to blocked path');
      assert.equal(counts[h],Math.max(...open.map(i=>counts[i])));
    }
    legal.forEach(visit);
    return open;
  }
  visit(root);
  return visited;
}
function replay(root,visited,byHint=false){
  let s=U.make(root.level),count=0;
  while(!s.won){
    const mask=s.parts.reduce((a,p,i)=>p?a|(1<<i):a,0);
    const safe=visited.get(mask);assert.ok(safe?.length);
    if(!byHint){
      // Include a random tap, which can be blocked or already cleared.
      const i=random(s.parts.length);stats.randomTaps++;
      const m=U.move(s,i);
      if(m){s=m.state;count++;continue}
    }
    const i=byHint?U.hint(s):safe[random(safe.length)];
    const m=U.move(s,i);assert.ok(m);
    count++;s=m.state;
  }
  assert.equal(count,root.par);
  assert.equal(U.hint(s),null);
  assert.ok(s.parts.every(p=>p===null));
  if(!byHint)stats.randomWins++;
}
for(let i=0;i<U.levels;i++){
  const s=U.make(i);stats.boards++;
  assert.deepEqual(s,U.make(i));assert.equal(s.level,i);assert.equal(s.won,false);
  unique.add(JSON.stringify(s.parts.map(p=>p.path)));
  assert.equal(U.move(s,-1),null);assert.equal(U.move(s,s.parts.length),null);
  const occupied=checkGeometry(s);
  const visited=exhaustive(s);
  stats.positions+=visited.size;
  replay(s,visited,true);
  for(let j=0;j<200;j++)replay(s,visited);
  console.log('Board',i+1,s.n+'×'+s.n,occupied+' cells',s.parts.length+' paths',visited.get((1<<s.parts.length)-1).length+' opening choices',visited.size+' positions');
}
assert.equal(unique.size,U.levels);assert.equal(U.levels,18);
console.log(stats);
