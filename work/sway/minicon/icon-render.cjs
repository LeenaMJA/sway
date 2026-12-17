const {writeFileSync, mkdirSync}=require('node:fs');
const {execFileSync}=require('node:child_process');
process.chdir(__dirname);
const shape='M390 100H634C721 100 765 100 812 124C851 144 880 173 900 212C924 259 924 303 924 390V634C924 721 924 765 900 812C880 851 851 880 812 900C765 924 721 924 634 924H390C303 924 259 924 212 900C173 880 144 851 124 812C100 765 100 721 100 634V390C100 303 100 259 124 212C144 173 173 144 212 124C259 100 303 100 390 100Z';
const bow='M50 39 C36 20 23 8 13 14 C2 21 4 45 18 47 C27 49 40 43 50 39 C60 43 73 49 82 47 C96 45 98 21 87 14 C77 8 64 20 50 39 Z M49 40 C39 47 45 68 25 72 M51 40 C61 47 55 68 75 72';
const art='<path d="'+bow+'" fill="none" stroke="#ad526d" stroke-width="7.4" stroke-linecap="round" stroke-linejoin="round"/>';
const svg='<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="2048" viewBox="0 0 1024 1024"><path fill="#fbe4ea" d="'+shape+'"/><g transform="translate(187 239) scale(6.5)">'+art+'</g></svg>';
writeFileSync('bow.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 84">'+art+'</svg>');
writeFileSync('icon-source.svg',svg);
const run=(tool,params)=>execFileSync(tool,params,{stdio:'pipe'});
run('/usr/bin/xcrun',['clang','-fobjc-arc','-framework','AppKit','icon-export.m','-o','icon-export']);
run('./icon-export',[]);
mkdirSync('icon-sway.iconset',{recursive:true});
for (const n of [16,32,128,256,512]) for (const d of [1,2]){
  const name='icon-sway.iconset/icon_'+n+'x'+n+(d===1?'':'@2x')+'.png';
  run('/usr/bin/sips',['-Z',String(n*d),'icon-source.png','--out',name]);
}
run('/usr/bin/iconutil',['-c','icns','icon-sway.iconset','-o','Sway.icns']);
console.log('The Sway icon set was exported as Sway.icns.');
