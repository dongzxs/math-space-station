const {chromium}=require('playwright');
(async()=>{
  const b=await chromium.launch(); const pg=await b.newPage();
  await pg.addInitScript(()=>{ window.print=()=>{}; });
  await pg.goto('http://127.0.0.1:8000/',{waitUntil:'networkidle'});
  await pg.waitForTimeout(600);
  await pg.evaluate("App.wf.status='all'; go('wrong')");
  await pg.click('[data-act="print-wrong"]');
  await pg.emulateMedia({media:'print'});
  await pg.pdf({path:'示例_错题重做卷.pdf',format:'A4',printBackground:true});
  await pg.emulateMedia({media:'screen'}); await pg.evaluate("go('board')"); await pg.click('[data-act="print-week"]');
  await pg.emulateMedia({media:'print'}); await pg.pdf({path:'示例_家长周报.pdf',format:'A4',printBackground:true});
  console.log('pdf ok');
  await b.close();
})();
