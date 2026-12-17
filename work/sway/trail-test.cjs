'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const source=['jamlevels.js','unwind.js','trail.js'].map(f=>fs.readFileSync(path.join(__dirname,f),'utf8')).join('\n');
const {Trail,Unwind}=Function(source+'\nreturn {Trail,Unwind}')();
assert.equal(Trail.levels,18);
for(const i of [-1,18,1.5,NaN])assert.throws(()=>Trail.make(i,3),RangeError);
assert.deepEqual(Trail.make(0,-1),Trail.make(0,4294967295));
assert.deepEqual(Trail.make(0,4294967296),Trail.make(0,0));
assert.equal(Trail.make().chunks[0],3);
let boards=0,steps=0,peak=3;
for(let level=0;level<Trail.levels;level++){
 const base=Unwind.make(level),shapes=new Set(),routes=new Set(),palettes=new Set();
 const sizes=Trail.make(level).chunks;
 assert.ok(sizes.every((k,i)=>k>=3&&k<=7&&(!i||k>=sizes[i-1])));
 assert.equal(sizes.reduce((a,b)=>a+b,0),base.par);
 assert.ok(sizes.at(-1)>=peak);
 peak=sizes.at(-1);
 for(let r=0;r<512;r++){
  const seed=Math.imul(r,0x9e3779b9)>>>0;
  let s=Trail.make(level,seed);
  boards++;
  const {n,parts,route,chunks}=s;
  assert.deepEqual(chunks,sizes);
  assert.deepEqual(route.slice().sort((a,b)=>a-b),parts.map((_,i)=>i));
  shapes.add(JSON.stringify(parts.map(p=>p.path)));
  routes.add(route.join(' '));
  palettes.add(parts.map(p=>p.color).join(''));
  if(r<5)assert.deepEqual(s,Trail.make(level,seed));
  const occupied=new Set(),colors=new Map();
  parts.forEach((p,i)=>{
   const before=base.parts[i];
   assert.equal(before.path.length,p.path.length);
   assert.ok(p.color>=1&&p.color<=5);
   if(!colors.has(before.color))colors.set(before.color,p.color);
   assert.equal(p.color,colors.get(before.color));
   p.path.forEach((k,j)=>{
    assert.ok(Number.isInteger(k)&&k>=0&&k<n*n&&!occupied.has(k));
    occupied.add(k);
    if(j){
     const prev=p.path[j-1];
     assert.equal(Math.abs(k%n-prev%n)+Math.abs(Math.floor(k/n)-Math.floor(prev/n)),1);
    }
   });
  });
  assert.equal(colors.size,new Set(colors.values()).size);
  let offset=0;
  for(let number=0;number<chunks.length;number++){
   const sequence=route.slice(offset,offset+chunks[number]);
   for(let index=0;index<sequence.length;index++){
    assert.equal(s.won,false);
    if(r<4)s=JSON.parse(JSON.stringify(s));
    assert.deepEqual(Trail.chunk(s),{sequence,index,number});
    const i=sequence[index],line=s.parts[i].path;
    // Check exits independently by walking from the last two cells.
    const last=line.at(-1),before=line.at(-2);
    const dx=last%n-before%n,dy=Math.floor(last/n)-Math.floor(before/n);
    let x=last%n+dx,y=Math.floor(last/n)+dy;
    while(x>=0&&x<n&&y>=0&&y<n){
     assert.ok(!occupied.has(y*n+x));
     x+=dx;y+=dy;
    }
    line.forEach(k=>occupied.delete(k));
    const next=Unwind.move(s,i);
    assert.ok(next);
    assert.ok(s.parts[i]);
    s=next.state;
    assert.equal(s.parts[i],null);
    steps++;
   }
   offset+=sequence.length;
  }
  assert.equal(s.won,true);
  assert.equal(occupied.size,0);
  assert.deepEqual(Trail.chunk(s),{sequence:[],index:0,number:chunks.length});
 }
 assert.equal(shapes.size,8);
 assert.ok(palettes.size>=10&&routes.size>=2);
 assert.deepEqual(Unwind.make(level),base);
 console.log('Level',level+1,sizes.join('+'),routes.size,'routes,',palettes.size,'palettes');
}
assert.equal(peak,7);
console.log({boards,steps,peak});
