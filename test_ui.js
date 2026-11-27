/* jsdom 冒烟测试：真实 DOM 里跑通全部页面与交互 */
const fs=require('fs');
const {JSDOM,VirtualConsole}=require('jsdom');
const html=fs.readFileSync('数学空间站.html','utf8');
const errors=[];
const vc=new VirtualConsole();
vc.on('jsdomError',e=>errors.push('jsdomError: '+e.message));
vc.on('error',(...a)=>errors.push('console.error: '+a.join(' ')));
const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,url:'https://local.test/'});
const w=dom.window,d=w.document;
w.HTMLCanvasElement.prototype.getContext=()=>({clearRect(){},save(){},restore(){},translate(){},rotate(){},fillRect(){},set fillStyle(v){}});
w.print=()=>{ w.__printed=(d.getElementById('printArea').innerHTML||'').length; };
w.scrollTo=()=>{}; w.HTMLElement.prototype.scrollIntoView=()=>{};
w.URL.createObjectURL=()=>'blob:test'; w.URL.revokeObjectURL=()=>{};
w.HTMLElement.prototype.click=function(){ this.dispatchEvent(new w.MouseEvent('click',{bubbles:true})); };
const ev=(el,type)=>el.dispatchEvent(new w.Event(type,{bubbles:true}));
const click=sel=>{ const el=typeof sel==='string'?d.querySelector(sel):sel; if(!el) throw new Error('找不到元素 '+sel); el.dispatchEvent(new w.MouseEvent('click',{bubbles:true})); return el; };
const E=s=>w.eval(s);
const fails=[];
function ok(cond,msg){ if(!cond) fails.push(msg); }
function scan(label){
  const html=d.getElementById('main').innerHTML;
  ok(html.length>200,label+' 页面内容过少');
  ok(!/NaN|undefined|\[object Object\]/.test(html.replace(/undefined/g,m=>m)),label+' 含 NaN');
  if(/NaN|\[object Object\]/.test(html)) fails.push(label+' 渲染含 NaN/[object Object]');
  if(/>undefined</.test(html)||/\bundefined\b/.test(html.replace(/data-[a-z]+="undefined"/g,''))) fails.push(label+' 渲染含 undefined');
}
setTimeout(()=>{
try{
  ok(d.querySelectorAll('#tabs button').length===5,'导航数量');
  scan('今日');
  // 1. 全部页面
  ['map','lab','wrong','board','today'].forEach(p=>{ click(`#tabs button[data-page="${p}"]`); scan(p); });
  // 2. 每个知识点讲解卡
  const ids=E('TOPICS.map(t=>t.id)');
  ids.forEach(id=>{ E(`go('learn',{topic:'${id}'})`); scan('讲解卡 '+id);
    ok(d.querySelectorAll('.tier').length===3,'讲解卡三层难度 '+id);
    ok(d.querySelector('.figbox svg'),'讲解卡图形 '+id); });
  // 3. 完整练习闭环（基础层，全部答对）
  E("startSession('practice',{topic:'fracadd',tier:2})");
  for(let q=0;q<5;q++){
    const it=E('App.session.items[App.session.idx]');
    it.steps.forEach((st,i)=>{
      if(st.kind==='choice'){ click(`[data-act="opt"][data-i="${i}"][data-v="${st.answer.replace(/"/g,'&quot;')}"]`); }
      else if(st.kind==='frac'){
        const n=d.querySelector(`input[data-i="${i}"][data-part="n"]`), dd=d.querySelector(`input[data-i="${i}"][data-part="d"]`);
        n.value=String(st.n); ev(n,'input'); dd.value=String(st.d); ev(dd,'input');
      } else { const inp=d.querySelector(`input[data-i="${i}"]`); inp.value=String(st.answer); ev(inp,'input'); }
    });
    click('[data-act="submit"]');
    ok(d.querySelector('.verdict.good'),'第'+(q+1)+'题应判全对');
    click('[data-act="next"]');
  }
  ok(/本轮得分|练习报告|逐题回顾/.test(d.getElementById('main').innerHTML),'练习报告未生成');
  scan('练习报告');
  // 4. 故意答错 → 首个错步 + 错题本收录
  const before=E('S.wrong.length');
  E("startSession('practice',{topic:'decdiv',tier:3})");
  const it0=E('App.session.items[0]');
  it0.steps.forEach((st,i)=>{
    if(st.kind==='choice') click(`[data-act="opt"][data-i="${i}"][data-v="${st.options.find(o=>o!==st.answer).replace(/"/g,'&quot;')}"]`);
    else { const inp=d.querySelector(`input[data-i="${i}"]`); inp.value='999999'; ev(inp,'input'); }
  });
  click('[data-act="submit"]');
  ok(d.querySelector('.stepq.firstbad'),'未高亮首个错步');
  ok(d.querySelector('.verdict.bad'),'错误判题卡缺失');
  ok(E('S.wrong.length')===before+1,'错题未入本');
  click('[data-act="variant"]');
  ok(E('App.session.items.length')===7,'变式题未插入');
  // 5. 错题本
  E("App.wf.status='all'; go('wrong')"); scan('错题本');
  ok(d.querySelectorAll('.mrow').length>0,'错题列表为空');
  const wid=E('S.wrong[0].id');
  click(`[data-act="wrong-detail"][data-id="${wid}"]`);
  ok(d.getElementById('scrim').classList.contains('on'),'错题详情弹窗未打开');
  ok(d.getElementById('modalBody').innerHTML.length>200,'弹窗内容空');
  click('#modalClose');
  const n0=E('S.wrong.length');
  E(`wrongModal('${wid}')`); click(`[data-act="del-wrong"][data-id="${wid}"]`);
  ok(E('S.wrong.length')===n0-1,'删除失败');
  click('#toastAct'); ok(E('S.wrong.length')===n0,'撤销失败');
  // 筛选
  ['book','status','tag','sort'].forEach(k=>{ const el=d.querySelector(`[data-wf="${k}"]`); el.selectedIndex=Math.min(1,el.options.length-1); ev(el,'change'); });
  scan('错题本筛选');
  // 6. 复现队列
  E("App.wf.status='due'; render()");
  if(E('dueWrong().length')>0){ click('[data-act="review-due"]'); ok(E("App.session.mode")==='review','复现模式未启动');
    const st=E('App.session.items[0].steps[0]');
    if(st.kind==='choice') click(`[data-act="opt"][data-i="0"][data-v="${st.answer.replace(/"/g,'&quot;')}"]`);
    else { const inp=d.querySelector('input[data-i="0"]'); inp.value=String(st.answer); ev(inp,'input'); }
    E('App.session.items[0].steps.forEach((st,i)=>{ if(i===0) return; App.session.answers[i]= st.kind==="choice"?st.answer: st.kind==="frac"?{n:st.n,d:st.d}:String(st.answer); })');
    click('[data-act="submit"]');
    ok(E('S.wrong.filter(x=>x.reviews.length>0).length')>0,'复现结果未回写');
    E('App.session=null; go("today")');
  }
  // 7. 图形实验室：所有控件
  click('#tabs button[data-page="lab"]');
  const shapes=E("['par','tri','trap','comp','cube','motion','views','frac']");
  shapes.forEach(s=>{
    const sel=d.querySelector('[data-lab="shape"]'); sel.value=s; ev(sel,'input');
    ok(d.querySelector('#labFig svg'),'实验室图形 '+s);
    ['b','h','a','slant','scale'].forEach(k=>{ const r=d.querySelector(`[data-lab="${k}"]`); if(r){ r.value=r.max; ev(r,'input'); r.value=r.min; ev(r,'input'); } });
    ['grid','labels','cut','anim'].forEach(k=>{ const t=d.querySelector(`[data-lab-toggle="${k}"]`); if(t){ click(t); click(t); } });
    const th=d.querySelector('[data-lab="theme"]'); th.value='magenta'; ev(th,'input');
    scan('实验室 '+s);
  });
  click('[data-act="lab-rand"]'); click('[data-act="lab-reset"]');
  click('[data-act="lab-svg"]'); click('[data-act="lab-copy"]');
  E("App.lab.shape='tri'; render()"); click('[data-act="lab-quiz"]');
  ok(E("App.session.mode")==='single','按图出题失败');
  E('App.session=null');
  // 8. 单元测评 + 诊断
  E("startSession('test',{unit:'b6'})");
  ok(E('App.session.items.length')===12,'测评题量');
  E(`App.session.items.forEach((it,i)=>{ App.session.results[i]={score:i%4===0?0:1,firstBad:i%4===0?0:-1,res:[]}; }); App.session.idx=12; render()`);
  scan('测评报告');
  E("startSession('diag',{})"); ok(E('App.session.items.length')===18,'诊断题量'); E('App.session=null');
  // 9. 看板 + 打印 + 导出
  click('#tabs button[data-page="board"]'); scan('看板');
  ok(d.querySelectorAll('.heat .cell').length>=25,'热力图格子数');
  ['print-week'].forEach(a=>{ click(`[data-act="${a}"]`); ok(w.__printed>500,'周报打印内容不足'); });
  E("App.wf.status='all'; go('wrong')");
  click('[data-act="print-wrong"]'); ok(w.__printed>800,'错题卷打印内容不足');
  click('[data-act="print-answers"]'); ok(w.__printed>800,'答案版打印内容不足');
  click('#tabs button[data-page="board"]'); click('[data-act="export"]');
  // 10. 音效开关 / 重置
  click('#sndBtn'); ok(E('S.settings.sound')===false,'静音切换失败'); click('#sndBtn');
  click('#tabs button[data-page="board"]'); click('[data-act="reset"]'); click('[data-act="reset-yes"]');
  ok(E('S.attempts.length')>50,'重置后无种子数据');
  // 11. 持久化
  ok(w.localStorage.getItem('math5lab.v1'),'数据未持久化');
}catch(e){ fails.push('运行异常: '+e.stack.split('\n').slice(0,3).join(' | ')); }
  const real=errors.filter(e=>!/Not implemented|Could not parse CSS|Error: Not implemented/.test(e));
  console.log('页面/交互冒烟测试完成');
  console.log('jsdom 错误:',real.length?real.slice(0,5):'无');
  if(fails.length){ console.log('\n❌ '+fails.length+' 项失败:'); console.log([...new Set(fails)].slice(0,25).join('\n')); process.exit(1); }
  console.log('✅ 全部通过');
  process.exit(0);
},300);
