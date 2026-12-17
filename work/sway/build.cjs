const fs=require('node:fs');
process.chdir(__dirname);
const read=f=>fs.readFileSync(f,'utf8');
const js=['jamlevels.js','unwind.js','trail.js','patch.js','echo.js','swap.js','memory.js','graphics.js','art.js','render.js','homes.js','recall.js','game.js'].map(read).join('\n');
new Function(js);
const html=read('base.html').replace('/*CSS*/',()=>['minimal.css','patch.css','echo.css','swap.css'].map(read).join('\n')).replace('/*JS*/',()=>js);
fs.writeFileSync('../../outputs/Sway.html',html);
console.log('Sway.html',html.length);
