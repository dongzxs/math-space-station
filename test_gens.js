/* 出题引擎自测：每个知识点 × 每个难度，批量生成并验证答案自洽 */
const fs=require('fs');
const files=['figures.js','data.js','gens.js','engine.js'];
let code=files.map(f=>fs.readFileSync('src/'+f,'utf8').split('\n').filter(l=>!l.trim().startsWith('if(typeof module')).join('\n')).join('\n');
const api=new Function(code+`; return {Fig,Chart,TOPICS,UNITS,TMAP,GENS,makeItem,judgeItem,judgeStep,buildTest,buildDiag,buildSession,seed,mastery,unitStat,boot,Store,simp,gcd,lcm};`)();
const {TOPICS,makeItem,judgeItem,buildTest,buildDiag,seed}=api;

let total=0, fails=[], svgs=0;
function correctAnswers(it){
  return it.steps.map(st=> st.kind==='choice'||st.kind==='text' ? st.answer : st.kind==='frac' ? {n:st.n,d:st.d} : String(st.answer));
}
function check(it,label){
  total++;
  if(!it.steps||!it.steps.length) return fails.push(label+' 无步骤');
  if(!it.solution||!it.solution.length) return fails.push(label+' 无解析');
  if(!it.stem) fails.push(label+' 无题干');
  it.steps.forEach((st,i)=>{
    if(st.kind==='choice'){
      if(!st.options||st.options.indexOf(st.answer)<0) fails.push(label+' step'+i+' 选项不含正确答案');
      if(new Set(st.options).size!==st.options.length) fails.push(label+' step'+i+' 选项重复: '+JSON.stringify(st.options));
    }
    if(st.kind==='num'&&!isFinite(st.answer)) fails.push(label+' step'+i+' 答案非数字 '+st.answer);
    if(st.kind==='frac'){ if(!(st.d>0)) fails.push(label+' step'+i+' 分母非法'); if(api.gcd(st.n,st.d)!==1) fails.push(label+' step'+i+' 未最简'); }
    if(!st.tag) fails.push(label+' step'+i+' 缺错因标签');
  });
  const j=judgeItem(it,correctAnswers(it));
  if(j.score!==1) fails.push(label+' 正确答案被判错 → '+JSON.stringify(j.res.map(r=>[r.given,r.expect,r.ok])));
  // 全空必须判错
  const j0=judgeItem(it,it.steps.map(()=>undefined));
  if(j0.score>=1) fails.push(label+' 空答案被判对');
  // 第一步故意答错，应定位到第 0 步
  const bad=correctAnswers(it); const st=it.steps[0];
  bad[0]= st.kind==='choice' ? (st.options.find(o=>o!==st.answer)||'x') : st.kind==='frac' ? {n:st.n+1,d:st.d} : String((Number(st.answer)||0)+7);
  const jb=judgeItem(it,bad);
  if(jb.firstBad!==0) fails.push(label+' 首错步定位失败 '+jb.firstBad);
  if(it.fig){ svgs++; if(it.fig.indexOf('<svg')<0||it.fig.indexOf('NaN')>=0) fails.push(label+' 图形含 NaN 或非 SVG'); }
  if(it.figAfter&&(it.figAfter.indexOf('NaN')>=0)) fails.push(label+' 讲解图含 NaN');
}
TOPICS.forEach(t=>{
  [1,2,3].forEach(tier=>{
    for(let k=0;k<80;k++){
      let it;
      try{ it=makeItem(t.id,tier); }
      catch(e){ fails.push(t.id+' tier'+tier+' 生成异常: '+e.message); return; }
      check(it,t.id+'/T'+tier+'#'+k);
    }
  });
});
// 图形渲染器覆盖
const F=api.Fig;
const figCalls=[
 ()=>F.parallelogram({b:6,h:4,cut:true,animate:true,grid:true}),
 ()=>F.triangle({b:6,h:4,apex:8,double:true}),
 ()=>F.trapezoid({a:4,b:9,h:5,double:true,grid:true}),
 ()=>F.composite({kind:'L'}),()=>F.composite({kind:'house'}),()=>F.composite({kind:'trap'}),
 ()=>F.cuboid({l:5,w:3,h:4}),()=>F.cuboid({l:5,w:3,h:4,mode:'net'}),()=>F.cuboid({l:5,w:3,h:4,cubes:true}),
 ()=>F.views({grid:[[3,1],[2,2]],show:['front','left','top']}),
 ()=>F.motion({mode:'translate'}),()=>F.motion({mode:'reflect'}),()=>F.motion({mode:'rotate',dir:'cw'}),()=>F.motion({mode:'rotate',dir:'ccw',angle:180}),
 ()=>F.fracBar({parts:4,shaded:3,parts2:8,shaded2:6}),()=>F.fracCircle({parts:6,shaded:2}),
 ()=>F.numberLine({from:0,to:2,step:.25,major:1,marks:[{v:1.75,t:'7/4'}]}),
 ()=>F.decGrid({}),()=>F.placeValue({value:3.05,names:['个位','十分位','百分位']}),
 ()=>F.balance({}),()=>F.trees({mode:'both'}),()=>F.trees({mode:'one'}),()=>F.trees({mode:'none'}),
 ()=>F.array({}),()=>F.venn({}),()=>F.spinner({}),()=>F.segDiagram({}),
 ()=>F.bars({}),()=>F.lineChart({}),()=>F.divModel({}),()=>F.unitScale({}),
 ()=>api.Chart.ring(72),()=>api.Chart.radar([{label:'A',v:80},{label:'B',v:60},{label:'C',v:90},{label:'D',v:40},{label:'E',v:70}]),
 ()=>api.Chart.trend([{d:'1',v:50},{d:'2',v:80}]),()=>api.Chart.hbars([{label:'x',v:3}]),()=>api.Chart.donut([{v:3},{v:5}]),()=>api.Chart.stack([{d:'1',ok:3,no:2}])
];
figCalls.forEach((f,i)=>{ let s; try{ s=f(); }catch(e){ return fails.push('图形#'+i+' 异常 '+e.message); }
  svgs++; if(!s||s.indexOf('<svg')<0) fails.push('图形#'+i+' 非 SVG'); if(/NaN|undefined|Infinity/.test(s)) fails.push('图形#'+i+' 含 NaN/undefined'); });

// 组卷 & 种子
const t1=buildTest('a6'); if(t1.length!==12) fails.push('单元测评题量不是 12');
const tiers={}; t1.forEach(i=>tiers[i.tier]=(tiers[i.tier]||0)+1);
if(tiers[1]!==5||tiers[2]!==4||tiers[3]!==3) fails.push('难度配比错误 '+JSON.stringify(tiers));
const dg=buildDiag(); if(dg.length!==18) fails.push('诊断卷题量不是 18');
const sd=seed(); if(sd.attempts.length<80) fails.push('种子数据太少'); if(sd.wrong.length<8) fails.push('种子错题太少');
sd.wrong.forEach(w=>{ if(!w.steps||!w.solution) fails.push('种子错题结构缺失'); });

// 泄题检查：题图不得直接给出答案
const leak=[];
for(let k=0;k<40;k++){
  const dd=makeItem('decdiv',3); if(dd.fig.includes('可以分成 '+dd.steps[2].answer)) leak.push('decdiv 图给出商');
  const fa=makeItem('fracadd',2); if(fa.fig.includes('通分后分母')||fa.fig.includes('结果 ')) leak.push('fracadd 图给出结果');
  const gl=makeItem('gcflcm',1); if(!gl.fig.includes('>?<')) leak.push('gcflcm 图给出最大公因数');
  const au=makeItem('areaunit',2); if(/×10000|×100</.test(au.fig)) leak.push('areaunit 图给出进率');
  const tr=makeItem('trees',1); if(tr.fig.includes('棵数 = 间隔数 + 1')) leak.push('trees 图给出法则');
  const vo=makeItem('volume',3); if(vo.fig.includes('上升 '+vo.steps[0].answer)) leak.push('volume 图给出上升高度');
  const ff=makeItem('findfake',2); if(!ff.fig.includes('? 个')) leak.push('findfake 图给出分法');
  const fm=makeItem('fracmeaning',2); if(fm.fig.includes('parts2')) leak.push('fracmeaning 图给出通分结果');
  const mo=makeItem('motion',1); if(mo.fig.includes('A′')) leak.push('motion 图给出平移结果');
  const ob=makeItem('obs',2); if(ob.fig.includes('从正面看')) leak.push('obs 图给出视图');
}
if(leak.length) fails.push(...leak);
console.log('题目校验:',total,'道 · SVG 校验:',svgs,'个 · 泄题检查:',leak.length?'❌':'通过');
console.log('难度配比:',JSON.stringify(tiers),'· 诊断卷',dg.length,'题 · 种子作答',sd.attempts.length,'条 / 错题',sd.wrong.length,'道');
if(fails.length){ console.log('\n❌ 问题 '+fails.length+' 条（去重前 25 条）：'); console.log([...new Set(fails.map(f=>f.replace(/#[0-9]+/,'')))].slice(0,40).join('\n')); process.exit(1); }
console.log('\n✅ 全部通过');
