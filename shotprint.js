const {chromium}=require('playwright');
(async()=>{
  const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:900,height:1200}});
  await pg.addInitScript(()=>{window.print=()=>{}});
  await pg.goto('http://127.0.0.1:8000/',{waitUntil:'networkidle'}); await pg.waitForTimeout(500);
  await pg.evaluate("go('board')"); await pg.click('[data-act="print-week"]');
  await pg.emulateMedia({media:'print'}); await pg.waitForTimeout(300);
  await pg.locator('#printArea').screenshot({path:'shots/13-print-week.png'});
  console.log('ok'); await b.close();
})();
