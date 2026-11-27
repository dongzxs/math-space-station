const {chromium}=require('playwright');
const fs=require('fs');
(async()=>{
  const b=await chromium.launch();
  const pg=await b.newPage({viewport:{width:1280,height:1000},deviceScaleFactor:1});
  const errs=[];
  pg.on('console',m=>{ if(m.type()==='error') errs.push(m.text()); });
  pg.on('pageerror',e=>errs.push('pageerror: '+e.message));
  await pg.goto('http://127.0.0.1:8000/',{waitUntil:'networkidle'});
  await pg.waitForTimeout(900);
  fs.mkdirSync('shots',{recursive:true});
  const shot=async(name,fn)=>{ if(fn) await fn(); await pg.waitForTimeout(700); await pg.screenshot({path:'shots/'+name+'.png',fullPage:false}); };
  await shot('01-today');
  await shot('02-map',async()=>{ await pg.click('#tabs button[data-page="map"]'); });
  await shot('03-learn',async()=>{ await pg.evaluate("go('learn',{topic:'areatri'})"); });
  await shot('04-practice-wrong',async()=>{
    await pg.evaluate("startSession('practice',{topic:'decdiv',tier:3})");
    await pg.waitForTimeout(300);
    const it=await pg.evaluate('App.session.items[0]');
    for(let i=0;i<it.steps.length;i++){
      const st=it.steps[i];
      if(st.kind==='choice'){ await pg.evaluate(([i,v])=>{App.session.answers[i]=v;render();},[i,st.answer]); }
      else { const val = i===1 ? String(Number(st.answer)/10) : String(st.answer);
        await pg.fill(`input[data-i="${i}"]`,val); }
    }
    await pg.click('[data-act="submit"]');
  });
  await shot('05-lab',async()=>{ await pg.evaluate("App.session=null;App.lab.shape='par';App.lab.cut=true;go('lab')"); });
  await shot('06-lab-cube',async()=>{ await pg.evaluate("App.lab.shape='cube';App.lab.cut=true;App.lab.b=6;App.lab.a=4;App.lab.h=5;render()"); });
  await shot('07-wrong',async()=>{ await pg.evaluate("App.wf.status='all';go('wrong')"); });
  await shot('08-board',async()=>{ await pg.click('#tabs button[data-page="board"]'); });
  await pg.evaluate("window.scrollTo(0,700)"); await pg.waitForTimeout(500);
  await pg.screenshot({path:'shots/09-board-charts.png'});
  await shot('10-report',async()=>{
    await pg.evaluate("startSession('test',{unit:'a6'}); App.session.items.forEach((it,i)=>{App.session.results[i]={score:i%4===0?0:1,firstBad:i%4===0?1:-1,res:[]};}); App.session.idx=12; render();");
  });
  // 平板尺寸
  const pg2=await b.newPage({viewport:{width:834,height:1112}});
  await pg2.goto('http://127.0.0.1:8000/',{waitUntil:'networkidle'}); await pg2.waitForTimeout(800);
  await pg2.screenshot({path:'shots/11-tablet-today.png'});
  await pg2.evaluate("go('learn',{topic:'fracadd'})"); await pg2.waitForTimeout(600);
  await pg2.screenshot({path:'shots/12-tablet-learn.png'});
  console.log('console errors:',errs.length?errs.slice(0,6):'无');
  await b.close();
})();
