const {chromium,webkit,firefox}=require('playwright-core');
const path=require('node:path'),{pathToFileURL}=require('node:url');
async function test(run,btype=chromium){
let browser;
try{
browser=await btype.launch({headless:true});
let page=await browser.newPage({viewport:{width:930,height:800}});
page.on('pageerror',e=>console.error('pageerror',e)); page.on('console',msg=>{if(msg.type()==='error')console.error(msg.text())});
let file=pathToFileURL(path.resolve(__dirname,'../../outputs/Sway.html')).href;
await page.goto(file); await page.waitForTimeout(220);
let snap=async name=>page.screenshot({path:path.resolve(__dirname,name+'.png')});
await run(page,snap);
}finally{await browser?.close()}
}
module.exports={test,chromium,webkit,firefox};
if(require.main===module)test(async(page,snap)=>{await snap('front')});
