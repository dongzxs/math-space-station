/* ============================================================
   ui.js — 页面渲染与交互
   ============================================================ */
const App = {
  page:'today', book:'5a', topic:null, openUnits:{a2:true,a6:true,b4:true,b6:true},
  session:null, wf:{book:'all',tag:'all',status:'due',q:'',sort:'new'}, wsel:{},
  lab:{shape:'par',b:6,h:4,a:3,slant:2,w:3,grid:true,labels:true,cut:false,anim:true,scale:34,theme:'blue',angle:90,unit:'cm',mode:'translate'},
  lastDeleted:null, timer:null
};
const $ = s=>document.querySelector(s);
const $$ = s=>Array.from(document.querySelectorAll(s));
const h = s=>String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const pct = v=>v==null?'—':v+'%';

/* ---------------- 导航 ---------------- */
function go(page,opt){
  opt=opt||{};
  App.page=page;
  if(opt.book) App.book=opt.book;
  if(opt.topic) App.topic=opt.topic;
  if(opt.session!==undefined) App.session=opt.session;
  window.scrollTo({top:0,behavior:'smooth'});
  render();
}
function toast(msg,actionLabel,action){
  const t=$('#toast'); t.innerHTML=h(msg)+(actionLabel?' <button class="btn sm ghost" id="toastAct" style="margin-left:8px">'+h(actionLabel)+'</button>':'');
  t.classList.add('on');
  if(actionLabel&&action) $('#toastAct').onclick=()=>{ action(); t.classList.remove('on'); };
  clearTimeout(t._t); t._t=setTimeout(()=>t.classList.remove('on'), actionLabel?6000:2600);
}
function confetti(){
  const c=$('#confetti'); const ctx=c.getContext('2d');
  c.width=innerWidth; c.height=innerHeight;
  const ps=[]; for(let i=0;i<90;i++) ps.push({x:innerWidth/2+(Math.random()-.5)*260,y:innerHeight*.35,vx:(Math.random()-.5)*7,vy:-Math.random()*11-3,c:SERIES[i%8],s:4+Math.random()*5,r:Math.random()*6});
  let t0=performance.now();
  function frame(t){
    const dt=Math.min(32,t-t0)/16; t0=t;
    ctx.clearRect(0,0,c.width,c.height);
    ps.forEach(p=>{ p.x+=p.vx*dt; p.y+=p.vy*dt; p.vy+=.32*dt; p.r+=.14*dt;
      ctx.save(); ctx.translate(p.x,p.y); ctx.rotate(p.r); ctx.fillStyle=p.c; ctx.fillRect(-p.s/2,-p.s/2,p.s,p.s*.6); ctx.restore(); });
    if(t-start<1900) requestAnimationFrame(frame); else ctx.clearRect(0,0,c.width,c.height);
  }
  const start=performance.now(); requestAnimationFrame(frame);
}

/* ---------------- 主渲染 ---------------- */
function render(){
  $$('#tabs button').forEach(b=>b.classList.toggle('on', b.dataset.page===App.page||(App.page==='learn'&&b.dataset.page==='map')||(App.page==='practice'&&b.dataset.page==='today')));
  const due=dueWrong().length;
  $('#dueBdg').textContent=due; $('#dueBdg').style.display=due?'':'none';
  $('#streakN').textContent=streak();
  $('#sndBtn').classList.toggle('off', !S.settings.sound);
  $('#sndBtn').innerHTML=S.settings.sound?ICON.sound:ICON.mute;
  const views={today:vToday,map:vMap,learn:vLearn,practice:vPractice,lab:vLab,wrong:vWrong,board:vBoard};
  $('#main').innerHTML=(views[App.page]||vToday)();
  if(App.page==='lab') bindLab();
  if(App.page==='practice') bindPractice();
  if(App.page==='wrong') bindWrong();
  updateTimer();
}
const ICON={
  sound:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M17 8a5 5 0 0 1 0 8"/></svg>',
  mute:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M17 9l4 6M21 9l-4 6"/></svg>',
  print:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9V3h12v6M6 18H4v-6h16v6h-2M8 14h8v7H8z"/></svg>',
  down:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 3v12M7 11l5 5 5-5M4 21h16"/></svg>',
  up:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 21V9M7 13l5-5 5 5M4 3h16"/></svg>'
};

/* ================= 今日 ================= */
function vToday(){
  const rec=recommend(), m=mastery(rec.id), due=dueWrong();
  const b5a=bookStat('5a'), b5b=bookStat('5b');
  const todayAtt=S.attempts.filter(a=>dayKey(a.ts)===today());
  const doneReview=due.length===0&&S.wrong.length>0;
  const learned=todayAtt.length>=5, tested=S.tests.some(t=>dayKey(t.ts)===today());
  return `
  <div class="hero">
    <div class="spread">
      <div>
        <h2>${h(S.name)}，今天用 20 分钟，把 <em style="font-style:normal;color:#a3e635">${h(rec.name)}</em> 拿下</h2>
        <p>系统按“掌握度最低 + 考频最高”自动排课 · 五上 ${pct(b5a)} · 五下 ${pct(b5b)} · 今日已练 ${todayAtt.length} 题</p>
      </div>
      <div class="row">
        <button class="btn lime" data-act="start-rec">开始今日训练 ▶</button>
        <button class="btn ghost" data-act="diag">入学诊断卷</button>
      </div>
    </div>
    <div class="plan">
      <div class="step ${doneReview?'done':''}" data-act="go-wrong">
        <div class="n">STEP 1 · 5 分钟</div><div class="t">错题复现</div>
        <div class="d">${due.length?'今天有 '+due.length+' 道错题到期，做变式题而不是原题':'暂无到期错题，保持住！'}</div>
      </div>
      <div class="step ${learned?'done':''}" data-act="open-topic" data-id="${rec.id}">
        <div class="n">STEP 2 · 10 分钟</div><div class="t">学 + 练：${h(rec.name)}</div>
        <div class="d">当前掌握度 ${pct(m.v)} · ${LINES[rec.line].name} · 三层难度自选</div>
      </div>
      <div class="step ${tested?'done':''}" data-act="go-board">
        <div class="n">STEP 3 · 5 分钟</div><div class="t">单元小测</div>
        <div class="d">${tested?'今天已完成测评，看看报告':'12 题 / 15 分钟，生成掌握度报告'}</div>
      </div>
    </div>
  </div>

  <div class="grid g4" style="margin-top:16px">
    <div class="card kpi"><div class="v">${pct(b5a)}</div><div class="l">五年级上册 掌握度</div></div>
    <div class="card kpi"><div class="v">${pct(b5b)}</div><div class="l">五年级下册 掌握度</div></div>
    <div class="card kpi"><div class="v">${due.length}</div><div class="l">今日待复习错题</div></div>
    <div class="card kpi"><div class="v">${S.wrong.filter(w=>w.grad).length}</div><div class="l">已攻克错题</div></div>
  </div>

  <div class="grid g2" style="margin-top:16px">
    <div class="card"><h3><span class="dot"></span>五条主线进度</h3>
      ${Object.keys(LINES).map(k=>{const st=lineStat(k);return `
        <div style="margin-bottom:11px">
          <div class="spread tiny"><b style="color:${LINES[k].color}">${k} · ${LINES[k].name}</b><span class="muted">${st.done}/${st.total} 个知识点已测评 · ${st.v}%</span></div>
          <div class="bar" style="margin-top:5px"><i style="width:${st.v}%;background:linear-gradient(90deg,${LINES[k].color},#22d3ee)"></i></div>
        </div>`}).join('')}
      <p class="tiny muted" style="margin:10px 0 0">主线 A 是三册分值最大的一条：整数 → 小数 → 分数，加减法的本质都是“相同计数单位才能直接相加减”。</p>
    </div>
    <div class="card"><h3><span class="dot"></span>最近 7 天练习量</h3>
      <div class="chart-wrap">${Chart.stack(dailyStack(7))}</div>
      <div class="legend2"><span><i style="background:#12b981"></i>做对</span><span><i style="background:#ff4d5e"></i>做错</span><span class="muted">连续学习 ${streak()} 天</span></div>
    </div>
  </div>

  <div class="section-h"><h2>最该补的 5 个知识点</h2><span>按掌握度升序 · 点击进入讲解卡</span></div>
  <div class="grid g3">
    ${TOPICS.map(t=>({t,m:mastery(t.id)})).filter(x=>x.m.v!=null).sort((a,b)=>a.m.v-b.m.v).slice(0,6).map(x=>`
      <div class="card" style="cursor:pointer" data-act="open-topic" data-id="${x.t.id}">
        <div class="spread"><span class="chip ${x.m.v>=70?'a':'r'}">${levelName(x.m.v)}</span><span class="tiny muted">${BOOKS[x.t.book].name} U${UMAP[x.t.unit].idx}</span></div>
        <div style="font-weight:750;font-size:15.5px;margin:8px 0 6px">${h(x.t.name)}</div>
        <div class="row"><div class="mini-bar" style="flex:1"><i style="width:${x.m.v}%;background:${x.m.v>=85?'#12b981':x.m.v>=70?'#ffb020':'#ff4d5e'}"></i></div><b class="mono">${x.m.v}%</b></div>
        <p class="tiny muted" style="margin:8px 0 0">${h(x.t.essence).slice(0,42)}…</p>
      </div>`).join('')}
  </div>`;
}

/* ================= 知识地图 ================= */
function vMap(){
  const units=UNITS.filter(u=>u.book===App.book);
  return `
  <h1 class="title">知识地图 · <em>${BOOKS[App.book].name}</em></h1>
  <p class="sub">${BOOKS[App.book].note}</p>
  <div class="book-tabs">
    ${Object.keys(BOOKS).map(b=>`<button class="${App.book===b?'on':''}" data-act="book" data-id="${b}">${BOOKS[b].name}<span class="tiny" style="opacity:.7;margin-left:6px">${BOOKS[b].tag}</span></button>`).join('')}
    <div style="margin-left:auto" class="legend">
      <span><i style="background:#c3c8dc"></i>未测评</span><span><i style="background:#ff4d5e"></i>待巩固 &lt;70</span>
      <span><i style="background:#ffb020"></i>基本掌握 70–84</span><span><i style="background:#12b981"></i>熟练 ≥85</span>
    </div>
  </div>
  ${units.map(u=>{
    const st=unitStat(u.id), ts=TOPICS.filter(t=>t.unit===u.id), open=App.openUnits[u.id];
    const last=S.tests.filter(t=>t.unit===u.id).slice(-1)[0];
    return `<div class="unit ${open?'open':''}">
      <div class="unit-h" data-act="toggle-unit" data-id="${u.id}">
        <div class="idx">${u.idx}</div>
        <div><div class="nm">${h(u.name)}</div><div class="old">${h(u.old)} · 主线 ${u.line} ${LINES[u.line].name}</div></div>
        <div class="sc">
          ${last?`<span class="chip b">上次测评 ${last.score}/${last.total}</span>`:''}
          <span class="chip ${st.v==null?'':st.v>=85?'g':st.v>=70?'a':'r'}">${st.v==null?'未测评':st.v+'%'}</span>
          <span class="tiny muted">覆盖 ${Math.round(st.cover*100)}%</span>
          <button class="btn sm ghost" data-act="unit-test" data-id="${u.id}">单元测评</button>
        </div>
      </div>
      <div class="unit-body">
        ${ts.map(t=>{const m=mastery(t.id);return `
          <div class="topic-row" data-act="open-topic" data-id="${t.id}">
            <span class="st ${level(m.v)}"></span>
            <div><div class="nm">${h(t.name)}</div><div class="meta">考频权重 ${t.w}/5 · ${m.n} 条作答记录${t.prereq.length?' · 前置：'+t.prereq.map(p=>TMAP[p].name).join('、'):''}</div></div>
            <div class="go"><div class="mini-bar"><i style="width:${m.v||0}%;background:${m.v==null?'#c3c8dc':m.v>=85?'#12b981':m.v>=70?'#ffb020':'#ff4d5e'}"></i></div>
              <b class="mono tiny">${pct(m.v)}</b><span class="chip ${t.line==='A'?'b':t.line==='D'?'g':t.line==='C'?'p':t.line==='B'?'v':'a'}">${t.line}</span></div>
          </div>`}).join('')}
      </div>
    </div>`}).join('')}
  <div class="card" style="margin-top:16px">
    <h3><span class="dot"></span>知识依赖：错在这里，根子可能在那里</h3>
    <div class="chart-wrap">${depGraph()}</div>
    <p class="tiny muted">箭头方向 = 先修 → 后续。练习判错后，系统会沿箭头回溯到最该补的前置知识点。</p>
  </div>`;
}
function depGraph(){
  const nodes=[
    {id:'decmul',x:70,y:40},{id:'decdiv',x:250,y:40},{id:'approx',x:430,y:40},
    {id:'letter',x:70,y:120},{id:'eq',x:250,y:120},{id:'eqapp',x:430,y:120},
    {id:'areapar',x:70,y:200},{id:'areatri',x:250,y:200},{id:'areacomp',x:430,y:200},{id:'cuboid',x:610,y:200},{id:'volume',x:790,y:200},
    {id:'factor',x:70,y:280},{id:'prime',x:250,y:280},{id:'gcflcm',x:430,y:280},{id:'fracadd',x:610,y:280}
  ];
  const pos={}; nodes.forEach(n=>pos[n.id]=n);
  let s=arrowDefs();
  TOPICS.forEach(t=>t.prereq.forEach(p=>{
    if(pos[t.id]&&pos[p]){
      const a=pos[p],b=pos[t.id];
      s+=`<path d="M ${a.x+120} ${a.y+16} C ${a.x+160} ${a.y+16}, ${b.x-40} ${b.y+16}, ${b.x} ${b.y+16}" fill="none" stroke="#b9c4ee" stroke-width="1.6" marker-end="url(#ar)"/>`;
    }
  }));
  nodes.forEach(n=>{
    const t=TMAP[n.id], m=mastery(n.id), col=m.v==null?'#eef1fb':m.v>=85?'rgba(18,185,129,.18)':m.v>=70?'rgba(255,176,32,.2)':'rgba(255,77,94,.16)';
    const bd=m.v==null?'#ccd4f7':m.v>=85?'#12b981':m.v>=70?'#ffb020':'#ff4d5e';
    s+=`<g style="cursor:pointer" data-act="open-topic" data-id="${n.id}"><rect x="${n.x}" y="${n.y}" width="120" height="32" rx="9" fill="${col}" stroke="${bd}" stroke-width="1.6"/>`+
      T(n.x+60,n.y+16,t.name.length>9?t.name.slice(0,9)+'…':t.name,{fs:11.5})+`</g>`;
  });
  return SVG(900,330,s);
}

/* ================= 讲解卡 ================= */
function vLearn(){
  const t=TMAP[App.topic]||TOPICS[0], m=mastery(t.id), u=UMAP[t.unit];
  return `
  <div class="crumb"><a data-act="book" data-id="${t.book}">${BOOKS[t.book].name}</a> › 第 ${u.idx} 单元 ${h(u.name)} › <b>${h(t.name)}</b></div>
  <div class="spread" style="margin-bottom:14px">
    <div><h1 class="title" style="font-size:24px">${h(t.name)}</h1>
      <div class="row tiny muted" style="margin-top:6px"><span class="chip b">主线 ${t.line} · ${LINES[t.line].name}</span><span class="chip">考频 ${t.w}/5</span><span class="chip ${m.v==null?'':m.v>=85?'g':m.v>=70?'a':'r'}">掌握度 ${pct(m.v)}</span><span>${h(u.old)}</span></div>
    </div>
    <button class="btn ghost" data-act="go-map">返回地图</button>
  </div>
  <div class="grid g2">
    <div class="card">
      <h3><span class="dot"></span>一句话本质</h3>
      <div class="essence">${h(t.essence)}</div>
      <h3 style="margin-top:18px"><span class="dot"></span>分步讲解</h3>
      <ol class="steps">${t.steps.map(s=>`<li><b>${h(s[0])}：</b>${h(s[1])}</li>`).join('')}</ol>
      <h3 style="margin-top:16px"><span class="dot"></span>高频错点</h3>
      ${t.pitfalls.map(p=>`<div class="pitfall"><span class="x">✘</span><div>${h(p[0])}<div class="tiny muted" style="margin-top:3px">错因标签：${h(p[1])}</div></div></div>`).join('')}
    </div>
    <div>
      <div class="card">
        <h3><span class="dot"></span>图解模型</h3>
        <div class="figbox">${t.fig()}</div>
        <div class="figcap">${h(t.figcap)}</div>
      </div>
      <div class="card" style="margin-top:16px">
        <h3><span class="dot"></span>知识网络</h3>
        <div class="tiny muted" style="margin-bottom:6px">前置知识（不牢就先补它）</div>
        <div class="row">${t.prereq.length?t.prereq.map(p=>`<span class="linkchip" data-act="open-topic" data-id="${p}">↖ ${h(TMAP[p].name)}</span>`).join(''):'<span class="tiny muted">本单元起点</span>'}</div>
        <div class="tiny muted" style="margin:12px 0 6px">后续生长</div>
        <div class="row">${t.next.length?t.next.map(p=>`<span class="linkchip" data-act="open-topic" data-id="${p}">↘ ${h(TMAP[p].name)}</span>`).join(''):'<span class="tiny muted">本册终点</span>'}</div>
        <p class="tiny" style="margin:12px 0 0;background:#f3f5ff;padding:9px 11px;border-radius:10px">🔗 ${h(t.connect)}</p>
      </div>
    </div>
  </div>

  <div class="section-h"><h2>选难度，开始练</h2><span>每层 5 题 · 判题会定位到第一个出错的步骤</span></div>
  <div class="tier-tabs">
    ${[1,2,3].map(k=>`<button class="tier t${k}" data-act="start" data-id="${t.id}" data-tier="${k}">
      <div class="t">${['','① 基础巩固','② 变式提升','③ 挑战综合'][k]} <span class="chip">${'★'.repeat(k)}</span></div>
      <div class="d">${['','单一步骤、数字友好，先把法则用对','换情境 / 逆向反求 / 设置易错陷阱','两步以上综合、跨知识点、含单位换算'][k]}</div>
      <div class="tiny muted" style="margin-top:6px">权重 ×${TIER_W[k]} · ${attemptsOf(t.id).filter(a=>a.tier===k).length} 题已练</div>
    </button>`).join('')}
  </div>`;
}

/* ================= 练习 / 测评 ================= */
function startSession(mode,opts){
  let items=[],title='';
  if(mode==='practice'){ items=buildSession(opts.topic,opts.tier,5); title=TMAP[opts.topic].name+' · '+TIER_NAME[opts.tier]; }
  if(mode==='test'){ items=buildTest(opts.unit); title='单元测评 · '+UMAP[opts.unit].name; }
  if(mode==='diag'){ items=buildDiag(); title='入学诊断卷 · 五上五下关键知识点'; }
  if(mode==='review'){ items=opts.items; title='错题复现 · 变式重做'; }
  if(mode==='single'){ items=opts.items; title=opts.title||'专项练习'; }
  App.session={mode,items,idx:0,answers:{},judged:null,results:[],t0:Date.now(),title,unit:opts.unit,topic:opts.topic,tier:opts.tier};
  go('practice');
}
function vPractice(){
  const se=App.session;
  if(!se) return `<div class="card empty">还没有进行中的练习。<div style="margin-top:12px"><button class="btn" data-act="start-rec">开始今日训练</button></div></div>`;
  if(se.idx>=se.items.length) return vReport();
  const it=se.items[se.idx], j=se.judged;
  return `
  <div class="spread" style="margin-bottom:12px">
    <div><div class="crumb" style="margin:0">${h(se.title)}</div>
      <div class="row tiny muted" style="margin-top:4px"><span class="chip ${it.tier===1?'g':it.tier===2?'a':'p'}">${TIER_NAME[it.tier]} ★${'★'.repeat(it.tier-1)}</span>
      <span class="chip b">${h(TMAP[it.topic].name)}</span><span id="timer" class="mono">00:00</span></div></div>
    <button class="btn ghost sm" data-act="quit">退出练习</button>
  </div>
  <div class="card">
    <div class="qhead"><b style="font-size:15px">第 ${se.idx+1} / ${se.items.length} 题</b>
      <div class="qdots">${se.items.map((x,i)=>`<i class="${i<se.idx?(se.results[i]&&se.results[i].score>=1?'done':'bad'):i===se.idx?'cur':''}"></i>`).join('')}</div>
    </div>
    <div class="stem">${it.stem}</div>
    ${it.fig?`<div class="figbox" style="margin-bottom:14px">${it.fig}</div>`:''}
    <div id="steps">
      ${it.steps.map((st,i)=>stepHtml(st,i,j)).join('')}
    </div>
    ${j?verdictHtml(it,j):`<div class="row" style="margin-top:14px"><button class="btn" data-act="submit">提交批改</button><span class="tiny muted">按 Enter 也可以提交 · 不用一次做完，写几步算几步</span></div>`}
  </div>`;
}
function stepHtml(st,i,j){
  const r=j?j.res[i]:null;
  const cls=j?(r.ok===1?'ok':'bad'+(j.firstBad===i?' firstbad':'')):'';
  let input='';
  const dis=j?'disabled':'';
  const val=App.session.answers[i];
  if(st.kind==='choice'){
    input=`<div class="row">${st.options.map(o=>{
      let c='opt'; if(j){ if(o===st.answer) c+=' ok'; else if(o===r.given) c+=' bad'; } else if(val===o) c+=' sel';
      return `<button class="${c}" data-act="opt" data-i="${i}" data-v="${h(o)}" ${j?'disabled':''}>${h(o)}</button>`}).join('')}</div>`;
  } else if(st.kind==='frac'){
    input=`<div class="row"><span class="frac"><input class="num" data-i="${i}" data-part="n" inputmode="numeric" ${dis} value="${j?h(String(r.given).split('/')[0]):h(val&&val.n||'')}"><span class="fl"></span><input class="den" data-i="${i}" data-part="d" inputmode="numeric" ${dis} value="${j?h(String(r.given).split('/')[1]):h(val&&val.d||'')}"></span>
      <span class="tiny muted">填最简分数</span></div>`;
  } else {
    input=`<div class="row"><input class="ans ${st.kind==='text'?'wide':''}" data-i="${i}" inputmode="decimal" ${dis} value="${j?h(r.given):h(val||'')}" placeholder="?">${st.suffix?`<span class="unit-suffix">${h(st.suffix)}</span>`:''}</div>`;
  }
  return `<div class="stepq ${cls}">
    <div class="lab"><span class="n">${i+1}</span><span>${h(st.label)}</span>${j?`<span style="margin-left:auto;font-weight:800;color:${r.ok===1?'#12b981':'#ff4d5e'}">${r.ok===1?'✓':r.ok===.5?'半对':'✗'}</span>`:''}</div>
    ${input}
    ${j&&r.ok<1?`<div class="tiny" style="margin-top:7px;color:#a80f1e">正确答案：<b>${h(r.expect)}</b>${st.hint?' · 提示：'+h(st.hint):''}</div>`:''}
  </div>`;
}
function se_mode_allows(){ const m=App.session&&App.session.mode; return m==='practice'||m==='single'; }
function verdictHtml(it,j){
  const t=TMAP[it.topic], bad=j.firstBad, tag=bad>=0?it.steps[bad].tag:null;
  const pre=bad>=0&&t.prereq.length?t.prereq[0]:null;
  return `<div class="verdict ${j.ok?'good':'bad'}">
    <h4>${j.ok?'✅ 全对！步骤也写对了':j.score===.5?'🟡 结果对，但没化成最简分数':'❌ 第 '+(bad+1)+' 步出错了'}</h4>
    ${!j.ok?`<div class="tagline"><span class="chip r">错因：${h(tag||'计算失误')}</span>${pre?`<span class="chip b" style="cursor:pointer" data-act="open-topic" data-id="${pre}">回溯前置：${h(TMAP[pre].name)} ↗</span>`:''}</div>`:''}
    <div style="margin-top:10px">
      <div class="tiny muted" style="margin-bottom:4px">完整过程</div>
      ${it.solution.map((s,i)=>`<div class="solstep"><span class="k">步${i+1}</span><span>${h(s)}</span></div>`).join('')}
    </div>
    ${it.figAfter?`<div class="figbox" style="margin-top:12px">${it.figAfter}</div>`:''}
    <div class="row" style="margin-top:14px">
      <button class="btn" data-act="next">${App.session.idx+1>=App.session.items.length?'查看本轮报告 ▶':'下一题 ▶'}</button>
      ${!j.ok&&se_mode_allows()?`<button class="btn amber" data-act="variant">同类变式再来 2 题</button><button class="btn ghost" data-act="open-topic" data-id="${it.topic}">回讲解卡</button>`:''}
    </div>
  </div>`;
}
function vReport(){
  const se=App.session, n=se.items.length;
  const ok=se.results.filter(r=>r.score>=1).length;
  const score=Math.round(ok/n*100);
  const byTopic={};
  se.items.forEach((it,i)=>{ const r=se.results[i]||{score:0}; (byTopic[it.topic]=byTopic[it.topic]||[]).push(r.score); });
  const dims=Object.keys(byTopic).map(k=>({label:TMAP[k].name.slice(0,6),v:Math.round(byTopic[k].reduce((a,b)=>a+b,0)/byTopic[k].length*100)}));
  const tags={}; se.items.forEach((it,i)=>{const r=se.results[i]; if(r&&r.firstBad>=0){const tg=it.steps[r.firstBad].tag; tags[tg]=(tags[tg]||0)+1;}});
  const tagItems=Object.keys(tags).map(k=>({label:k,v:tags[k],color:TAGS[k]}));
  const dur=Math.round((Date.now()-se.t0)/1000);
  return `
  <div class="hero"><div class="spread">
    <div><h2>${score>=85?'🎉 太棒了，这一轮达到熟练！':score>=70?'👍 基本掌握，再练几题就稳了':'💪 找到漏洞了，正是进步的开始'}</h2>
      <p>${h(se.title)} · 用时 ${Math.floor(dur/60)} 分 ${dur%60} 秒 · 正确 ${ok}/${n}</p></div>
    <div>${Chart.ring(score,140,'本轮得分')}</div>
  </div></div>
  <div class="grid g2" style="margin-top:16px">
    <div class="card"><h3><span class="dot"></span>逐知识点得分</h3>
      <div class="chart-wrap">${dims.length>2?Chart.radar(dims,280):Chart.hbars(dims.map(d=>({label:d.label,v:d.v,suffix:'%',color:d.v>=85?'#12b981':d.v>=70?'#ffb020':'#ff4d5e'})))}</div>
    </div>
    <div class="card"><h3><span class="dot"></span>本轮错因分布</h3>
      ${tagItems.length?`<div class="chart-wrap">${Chart.hbars(tagItems)}</div>`:'<div class="empty">本轮没有错误，保持！</div>'}
      <h3 style="margin-top:14px"><span class="dot"></span>下一步建议</h3>
      <ol class="steps">${reportAdvice(se).map(a=>`<li>${a}</li>`).join('')}</ol>
    </div>
  </div>
  <div class="card" style="margin-top:16px">
    <h3><span class="dot"></span>逐题回顾</h3>
    ${se.items.map((it,i)=>{const r=se.results[i]||{};return `
      <div class="mrow ${r.score>=1?'grad':''}" style="border-left-color:${r.score>=1?'#12b981':'#ff4d5e'}">
        <div class="q">${i+1}. ${it.stem}</div>
        <div class="mt"><span class="chip ${it.tier===1?'g':it.tier===2?'a':'p'}">${TIER_NAME[it.tier]}</span><span class="chip b">${h(TMAP[it.topic].name)}</span>
        ${r.firstBad>=0?`<span class="chip r">第 ${r.firstBad+1} 步 · ${h(it.steps[r.firstBad].tag)}</span>`:'<span class="chip g">全对</span>'}</div>
      </div>`}).join('')}
    <div class="row" style="margin-top:12px">
      <button class="btn" data-act="start-rec">继续今日训练</button>
      <button class="btn ghost" data-act="go-wrong">去错题本</button>
      <button class="btn ghost" data-act="go-board">看掌握度看板</button>
      <button class="btn pink" data-act="print-report">${ICON.print} 打印本轮报告</button>
    </div>
  </div>`;
}
function reportAdvice(se){
  const out=[];
  const bad=se.items.filter((it,i)=>se.results[i]&&se.results[i].score<1);
  const byT={}; bad.forEach(it=>byT[it.topic]=(byT[it.topic]||0)+1);
  Object.keys(byT).sort((a,b)=>byT[b]-byT[a]).slice(0,3).forEach(tid=>{
    const t=TMAP[tid];
    out.push('重学 <b>'+h(t.name)+'</b> 的讲解卡，再做 5 道变式题（'+h(t.pitfalls[0][0])+'）');
  });
  if(!out.length) out.push('本轮全对，可以挑战 ★★★ 层，或直接做下一个单元的测评。');
  out.push('明天开始系统会按 1 / 3 / 7 / 15 天推送这些错题的<b>变式题</b>，连对 2 次才算攻克。');
  return out;
}
function bindPractice(){
  const se=App.session; if(!se||se.idx>=se.items.length) return;
  $$('#steps input').forEach(inp=>{
    inp.addEventListener('input',()=>{
      const i=inp.dataset.i;
      if(inp.dataset.part){ se.answers[i]=se.answers[i]||{}; se.answers[i][inp.dataset.part]=inp.value; }
      else se.answers[i]=inp.value;
    });
    inp.addEventListener('keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); if(!se.judged) doSubmit(); } });
  });
  const first=$$('#steps input')[0]; if(first&&!se.judged) first.focus();
}
function doSubmit(){
  const se=App.session, it=se.items[se.idx];
  if(se.judged) return;
  const j=judgeItem(it,se.answers);
  se.judged=j; se.results[se.idx]=j;
  record(it,j,se.mode==='practice'?'practice':se.mode,se.answers);
  if(it._wid){ const w=S.wrong.find(x=>x.id===it._wid); if(w) reviewResult(w,j.ok); }
  Sfx.play(j.ok?'ok':'no');
  render();
  const v=$('.verdict'); if(v) v.scrollIntoView({behavior:'smooth',block:'nearest'});
}
function nextQ(){
  const se=App.session;
  se.idx++; se.answers={}; se.judged=null;
  if(se.idx>=se.items.length){
    if(se.mode==='test'){
      const ok=se.results.filter(r=>r.score>=1).length;
      S.tests.push({ts:Date.now(),unit:se.unit,score:ok,total:se.items.length,dur:Math.round((Date.now()-se.t0)/1000),
        detail:se.items.map((it,i)=>({topic:it.topic,ok:se.results[i].score>=1,tier:it.tier}))});
      Store.save(S);
    }
    if(se.mode==='diag'){ S.diagDone=true; Store.save(S); }
    if(se.results.filter(r=>r.score>=1).length/se.items.length>=.85){ Sfx.play('win'); confetti(); }
  }
  render();
}
function updateTimer(){
  if(App.timer){ clearInterval(App.timer); App.timer=null; }
  if(App.page!=='practice'||!App.session||App.session.idx>=App.session.items.length) return;
  const tick=()=>{ const el=$('#timer'); if(!el){clearInterval(App.timer);App.timer=null;return;}
    const s=Math.round((Date.now()-App.session.t0)/1000);
    el.textContent=String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0'); };
  tick(); App.timer=setInterval(tick,1000);
}

/* ================= 图形实验室 ================= */
const THEMES={blue:['#3b6dff','#f0479c','rgba(59,109,255,.18)'],green:['#12b981','#ffb020','rgba(18,185,129,.2)'],
  magenta:['#f0479c','#8b5cf6','rgba(240,71,156,.18)'],amber:['#ff7a45','#3b6dff','rgba(255,176,32,.22)'],cyan:['#22d3ee','#8b5cf6','rgba(34,211,238,.2)']};
function labFigure(){
  const L=App.lab, th=THEMES[L.theme]||THEMES.blue;
  const save=[C.blue,C.magenta,C.fillA];
  C.blue=th[0]; C.magenta=th[1]; C.fillA=th[2];
  let svg='',read=[];
  const u=L.unit;
  try{
    if(L.shape==='par'){
      svg=Fig.parallelogram({b:L.b,h:L.h,slant:L.slant,grid:L.grid,showHeight:L.labels,cut:L.cut,animate:L.anim,scale:L.scale,unit:u,area:L.labels});
      read=[['底',L.b+' '+u],['高',L.h+' '+u],['面积',rd(L.b*L.h,2)+' '+u+'²'],['等面积长方形',L.b+' × '+L.h]];
    } else if(L.shape==='tri'){
      svg=Fig.triangle({b:L.b,h:L.h,apex:L.slant,grid:L.grid,showHeight:L.labels,double:L.cut,scale:L.scale,unit:u,area:L.labels});
      read=[['底',L.b+' '+u],['高',L.h+' '+u],['面积',rd(L.b*L.h/2,2)+' '+u+'²'],['倍拼平行四边形',rd(L.b*L.h,2)+' '+u+'²']];
    } else if(L.shape==='trap'){
      svg=Fig.trapezoid({a:L.a,b:L.b,h:L.h,grid:L.grid,showHeight:L.labels,double:L.cut,scale:L.scale,unit:u,area:L.labels});
      read=[['上底',L.a+' '+u],['下底',L.b+' '+u],['高',L.h+' '+u],['面积',rd((L.a+L.b)*L.h/2,2)+' '+u+'²']];
    } else if(L.shape==='comp'){
      svg=Fig.composite({kind:'house',w:L.b,h:L.h,th:L.a,scale:L.scale,showArea:L.labels});
      read=[['长方形',rd(L.b*L.h,2)+' m²'],['三角形',rd(L.b*L.a/2,2)+' m²'],['合计',rd(L.b*L.h+L.b*L.a/2,2)+' m²']];
    } else if(L.shape==='cube'){
      svg=Fig.cuboid({l:L.b,w:L.a,h:L.h,mode:L.cut?'net':'solid',cubes:L.grid,scale:L.scale,unit:u,result:L.labels?('V='+L.b*L.a*L.h+' '+u+'³'):''});
      read=[['长×宽×高',L.b+'×'+L.a+'×'+L.h],['体积',L.b*L.a*L.h+' '+u+'³'],['表面积',2*(L.b*L.a+L.b*L.h+L.a*L.h)+' '+u+'²'],['棱长总和',4*(L.b+L.a+L.h)+' '+u]];
    } else if(L.shape==='motion'){
      svg=Fig.motion({mode:L.cut?'rotate':'translate',n:12,dx:L.slant,dy:L.a-1,angle:L.angle,cx:6,cy:6,scale:L.scale});
      read=[['运动方式',L.cut?'绕 O 旋转 '+L.angle+'°':'平移 ('+L.slant+', '+(L.a-1)+')'],['形状大小','不变'],['对应点距离','相等']];
    } else if(L.shape==='views'){
      const g=[[Math.max(1,Math.round(L.h/2)),Math.max(1,Math.round(L.a/2))],[Math.max(1,Math.round(L.slant)),1]];
      svg=Fig.views({grid:g,show:['front','left','top'],scale:L.scale});
      read=[['小正方体总数',g.flat().reduce((a,b)=>a+b,0)],['正面列数',g[0].length],['最高层数',Math.max(...g.flat())]];
    } else {
      svg=Fig.fracBar({parts:Math.max(2,L.b),shaded:Math.max(1,L.a),parts2:Math.max(2,L.b*2),shaded2:Math.max(1,L.a*2),label:L.a+'/'+L.b,label2:(L.a*2)+'/'+(L.b*2)+'（相等）'});
      read=[['分数',L.a+'/'+L.b],['分数单位','1/'+L.b],['基本性质','分子分母同 ×2'],['小数',rd(L.a/L.b,4)]];
    }
  } finally { C.blue=save[0]; C.magenta=save[1]; C.fillA=save[2]; }
  return {svg,read};
}
function vLab(){
  const L=App.lab, f=labFigure();
  const shapes=[['par','平行四边形'],['tri','三角形'],['trap','梯形'],['comp','组合图形'],['cube','长方体 / 正方体'],['motion','图形的运动'],['views','观察物体'],['frac','分数模型']];
  const sl=(k,label,min,max,step,val)=>`<div class="fld"><label>${label}<b>${val}</b></label><input type="range" data-lab="${k}" min="${min}" max="${max}" step="${step||1}" value="${val}"></div>`;
  const sw=(k,label,on)=>`<div class="sw ${on?'on':''}" data-lab-toggle="${k}"><span>${label}</span><span class="tg"></span></div>`;
  return `
  <h1 class="title">图形实验室 · <em>拖一拖，看懂公式怎么来的</em></h1>
  <p class="sub">所有图形都是实时生成的 SVG。改参数 → 图立刻变 → 面积/体积同步算给你看，还能“按当前图形出题”。</p>
  <div class="lab-wrap">
    <div class="ctrl">
      <h3>控制台</h3><div class="hint">14 个控件全部实时生效</div>
      <div class="fld"><label>图形类型</label><select data-lab="shape">${shapes.map(s=>`<option value="${s[0]}" ${L.shape===s[0]?'selected':''}>${s[1]}</option>`).join('')}</select></div>
      ${sl('b',L.shape==='cube'?'长':L.shape==='frac'?'分母':'底 / 下底',2,14,1,L.b)}
      ${sl('h',L.shape==='cube'?'高':'高',1,12,1,L.h)}
      ${sl('a',L.shape==='trap'?'上底':L.shape==='cube'?'宽':L.shape==='frac'?'分子':'辅助量 1',1,12,1,L.a)}
      ${sl('slant',L.shape==='tri'?'顶点水平位置':'斜移 / 水平平移',0,8,1,L.slant)}
      ${sl('scale','图形缩放',18,46,1,L.scale)}
      ${L.shape==='motion'?sl('angle','旋转角度',0,360,45,L.angle):''}
      <div class="fld"><label>长度单位</label><select data-lab="unit">${['cm','dm','m'].map(x=>`<option ${L.unit===x?'selected':''}>${x}</option>`).join('')}</select></div>
      <div class="fld"><label>配色主题</label><select data-lab="theme">${Object.keys(THEMES).map(t=>`<option value="${t}" ${L.theme===t?'selected':''}>${{blue:'电光蓝',green:'几何绿',magenta:'品红',amber:'琥珀',cyan:'青蓝'}[t]}</option>`).join('')}</select></div>
      ${sw('grid','网格 / 单位小方块',L.grid)}
      ${sw('labels','标注底、高与结果',L.labels)}
      ${sw('cut',L.shape==='cube'?'展开图模式':L.shape==='motion'?'旋转模式':'转化演示（剪拼 / 倍拼）',L.cut)}
      ${sw('anim','动画演示',L.anim)}
      <div class="btnrow">
        <button class="btn sm ghost" data-act="lab-rand">🎲 随机</button>
        <button class="btn sm ghost" data-act="lab-reset">↺ 重置</button>
      </div>
      <div class="btnrow">
        <button class="btn sm lime" data-act="lab-quiz">按此图出题</button>
        <button class="btn sm amber" data-act="lab-svg">${ICON.down} SVG</button>
      </div>
      <div class="btnrow"><button class="btn sm ghost" data-act="lab-copy">复制 SVG 源码</button></div>
    </div>
    <div>
      <div class="card">
        <div class="spread"><h3 style="margin:0"><span class="dot"></span>${shapes.find(s=>s[0]===L.shape)[1]}</h3>
          <span class="tiny muted">拖动左侧滑块，观察什么变了、什么没变</span></div>
        <div class="figbox" id="labFig" style="margin-top:12px;min-height:300px">${f.svg}</div>
        <div class="readout">${f.read.map(r=>`<div class="m"><div class="k">${h(r[0])}</div><div class="v">${h(r[1])}</div></div>`).join('')}</div>
      </div>
      <div class="card" style="margin-top:16px">
        <h3><span class="dot"></span>这个图形背后的“大想法”</h3>
        <ol class="steps">
          <li><b>转化：</b>不会算的图形，想办法变成会算的图形。平行四边形剪拼成长方形，三角形、梯形倍拼成平行四边形。</li>
          <li><b>不变量：</b>剪拼、平移、旋转都不改变面积；这就是公式成立的依据。</li>
          <li><b>对应：</b>底和高必须互相垂直对应，长方体的长宽高对应三组不同的面。</li>
          <li><b>单位：</b>长度单位是一维、面积是二维（进率 100）、体积是三维（进率 1000）。</li>
        </ol>
      </div>
    </div>
  </div>`;
}
function bindLab(){
  $$('[data-lab]').forEach(el=>{
    el.addEventListener('input',()=>{
      const k=el.dataset.lab, v=el.type==='range'?Number(el.value):el.value;
      App.lab[k]=v;
      if(k==='a'&&App.lab.shape==='frac'&&App.lab.a>App.lab.b) App.lab.a=App.lab.b;
      refreshLab();
    });
  });
  $$('[data-lab-toggle]').forEach(el=>el.addEventListener('click',()=>{ const k=el.dataset.labToggle; App.lab[k]=!App.lab[k]; render(); }));
}
function refreshLab(){
  const f=labFigure();
  const box=$('#labFig'); if(box) box.innerHTML=f.svg;
  const ro=$('.readout'); if(ro) ro.innerHTML=f.read.map(r=>`<div class="m"><div class="k">${h(r[0])}</div><div class="v">${h(r[1])}</div></div>`).join('');
  $$('.ctrl label b').forEach(()=>{});
  $$('[data-lab]').forEach(el=>{ if(el.type==='range'){ const lb=el.parentElement.querySelector('b'); if(lb) lb.textContent=el.value; } });
}
function labQuiz(){
  const L=App.lab; let it=null;
  if(L.shape==='par'||L.shape==='tri'||L.shape==='trap'){
    const tid=L.shape==='par'?'areapar':L.shape==='tri'?'areatri':'areatrap';
    it=makeItem(tid,2);
    const b=L.b,hh=L.h,a=Math.min(L.a,L.b-1)||3;
    if(L.shape==='par'){ it.fig=Fig.parallelogram({b,h:hh,slant:L.slant,unit:L.unit}); it.steps=[K('面积公式是',['底 × 高','底 × 高 ÷ 2','(底+高)×2','底 × 斜边'],'底 × 高','公式用错',''),N('面积 = ?',rd(b*hh,2),'公式用错','',' '+L.unit+'²')]; it.solution=['S = '+b+'×'+hh+' = '+rd(b*hh,2)+' '+L.unit+'²']; }
    if(L.shape==='tri'){ it.fig=Fig.triangle({b,h:hh,apex:L.slant,unit:L.unit}); it.steps=[N('底×高 = ?',b*hh,'公式用错',''),N('面积 = ?',rd(b*hh/2,2),'公式用错','别忘了 ÷2',' '+L.unit+'²')]; it.solution=['S = '+b+'×'+hh+'÷2 = '+rd(b*hh/2,2)+' '+L.unit+'²']; }
    if(L.shape==='trap'){ it.fig=Fig.trapezoid({a,b,h:hh,unit:L.unit}); it.steps=[N('上底+下底 = ?',a+b,'公式用错',''),N('面积 = ?',rd((a+b)*hh/2,2),'公式用错','÷2',' '+L.unit+'²')]; it.solution=['S = ('+a+'+'+b+')×'+hh+'÷2 = '+rd((a+b)*hh/2,2)+' '+L.unit+'²']; }
    it.stem='【实验室出题】求下面图形的面积（单位：'+L.unit+'）。';
  } else if(L.shape==='cube'){
    it=makeItem('volume',2);
    it.fig=Fig.cuboid({l:L.b,w:L.a,h:L.h,cubes:true,unit:L.unit});
    it.stem='【实验室出题】这个长方体长 '+L.b+' '+L.unit+'、宽 '+L.a+' '+L.unit+'、高 '+L.h+' '+L.unit+'，求体积与表面积。';
    it.steps=[N('体积 = ?',L.b*L.a*L.h,'公式用错','',' '+L.unit+'³'),N('表面积 = ?',2*(L.b*L.a+L.b*L.h+L.a*L.h),'公式用错','',' '+L.unit+'²')];
    it.solution=['V = '+L.b+'×'+L.a+'×'+L.h+' = '+L.b*L.a*L.h,'S = ('+L.b*L.a+'+'+L.b*L.h+'+'+L.a*L.h+')×2 = '+2*(L.b*L.a+L.b*L.h+L.a*L.h)];
  } else { it=makeItem(recommend().id,2); }
  startSession('single',{items:[it],title:'图形实验室 · 专项题'});
}
function downloadSVG(){
  const svg=labFigure().svg;
  try{
    const blob=new Blob([svg],{type:'image/svg+xml'});
    const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='图形-'+App.lab.shape+'.svg';
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),3000);
    toast('SVG 已导出');
  }catch(e){ copySVG(); }
}
function copySVG(){
  const svg=labFigure().svg;
  if(navigator.clipboard&&navigator.clipboard.writeText) navigator.clipboard.writeText(svg).then(()=>toast('SVG 源码已复制'),()=>fallbackCopy(svg));
  else fallbackCopy(svg);
}
function fallbackCopy(txt){
  const ta=document.createElement('textarea'); ta.value=txt; document.body.appendChild(ta); ta.select();
  try{ document.execCommand('copy'); toast('SVG 源码已复制'); }catch(e){ toast('复制失败，可改用导出 SVG'); }
  ta.remove();
}

/* ================= 错题本 ================= */
function wrongList(){
  const f=App.wf; let list=S.wrong.slice();
  if(f.book!=='all') list=list.filter(w=>TMAP[w.topic]&&TMAP[w.topic].book===f.book);
  if(f.tag!=='all') list=list.filter(w=>w.tag===f.tag);
  if(f.status==='due') list=list.filter(w=>!w.grad&&w.next<=Date.now());
  if(f.status==='open') list=list.filter(w=>!w.grad);
  if(f.status==='grad') list=list.filter(w=>w.grad);
  if(f.q) list=list.filter(w=>(w.stem+TMAP[w.topic].name+(w.tag||'')).toLowerCase().includes(f.q.toLowerCase()));
  if(f.sort==='new') list.sort((a,b)=>b.ts-a.ts);
  if(f.sort==='old') list.sort((a,b)=>a.ts-b.ts);
  if(f.sort==='topic') list.sort((a,b)=>TMAP[a.topic].name.localeCompare(TMAP[b.topic].name,'zh'));
  if(f.sort==='stage') list.sort((a,b)=>a.stage-b.stage);
  return list;
}
function vWrong(){
  const list=wrongList(), due=dueWrong();
  const byTopic={}; S.wrong.filter(w=>!w.grad).forEach(w=>byTopic[w.topic]=(byTopic[w.topic]||0)+1);
  const topicItems=Object.keys(byTopic).sort((a,b)=>byTopic[b]-byTopic[a]).slice(0,6).map(k=>({label:TMAP[k].name.slice(0,8),v:byTopic[k],color:'#f0479c'}));
  const tagItems=tagStats().slice(0,6);
  return `
  <h1 class="title">错题本 · <em>不是抄题，是复现引擎</em></h1>
  <p class="sub">错题按 1 / 3 / 7 / 15 天自动到期，每次推的是<b>换了数字的变式题</b>；连续做对 2 次才标记“已攻克”。</p>
  <div class="grid g4" style="margin-bottom:16px">
    <div class="card kpi"><div class="v">${S.wrong.length}</div><div class="l">累计错题</div></div>
    <div class="card kpi"><div class="v" style="background:linear-gradient(120deg,#ff4d5e,#f0479c);-webkit-background-clip:text;background-clip:text">${due.length}</div><div class="l">今日到期</div></div>
    <div class="card kpi"><div class="v" style="background:linear-gradient(120deg,#12b981,#a3e635);-webkit-background-clip:text;background-clip:text">${S.wrong.filter(w=>w.grad).length}</div><div class="l">已攻克</div></div>
    <div class="card kpi"><div class="v">${S.wrong.filter(w=>!w.grad).length}</div><div class="l">仍在复现中</div></div>
  </div>
  <div class="row" style="margin-bottom:14px">
    <button class="btn ${due.length?'lime':'ghost'}" data-act="review-due" ${due.length?'':'disabled'}>▶ 开始今日复现（${due.length} 题）</button>
    <button class="btn ghost" data-act="print-wrong">${ICON.print} 打印错题重做卷</button>
    <button class="btn ghost" data-act="print-answers">${ICON.print} 打印家长答案版</button>
    <button class="btn ghost sm" data-act="sel-all">全选/取消</button>
    <button class="btn pink sm" data-act="del-sel">删除所选</button>
  </div>
  <div class="card">
    <div class="filters">
      <select data-wf="book"><option value="all">全部册次</option><option value="5a" ${App.wf.book==='5a'?'selected':''}>五年级上册</option><option value="5b" ${App.wf.book==='5b'?'selected':''}>五年级下册</option></select>
      <select data-wf="status"><option value="due" ${App.wf.status==='due'?'selected':''}>今日到期</option><option value="open" ${App.wf.status==='open'?'selected':''}>未攻克</option><option value="grad" ${App.wf.status==='grad'?'selected':''}>已攻克</option><option value="all" ${App.wf.status==='all'?'selected':''}>全部</option></select>
      <select data-wf="tag"><option value="all">全部错因</option>${Object.keys(TAGS).map(t=>`<option ${App.wf.tag===t?'selected':''}>${t}</option>`).join('')}</select>
      <select data-wf="sort"><option value="new">最新优先</option><option value="old" ${App.wf.sort==='old'?'selected':''}>最早优先</option><option value="topic" ${App.wf.sort==='topic'?'selected':''}>按知识点</option><option value="stage" ${App.wf.sort==='stage'?'selected':''}>按复现进度</option></select>
      <input data-wf="q" placeholder="搜索题干 / 知识点…" value="${h(App.wf.q)}">
      <span class="tiny muted">共 ${list.length} 条</span>
    </div>
    ${list.length?list.map(w=>{
      const t=TMAP[w.topic], days=Math.ceil((w.next-Date.now())/DAY);
      return `<div class="mrow ${w.grad?'grad':''}" data-act="wrong-detail" data-id="${w.id}">
        <div class="row" style="align-items:flex-start">
          <input type="checkbox" data-sel="${w.id}" ${App.wsel[w.id]?'checked':''} style="margin-top:4px;width:17px;height:17px;accent-color:#3b6dff">
          <div style="flex:1">
            <div class="q">${w.stem}</div>
            <div class="mt">
              <span class="chip b">${h(t.name)}</span>
              <span class="chip ${w.tier===1?'g':w.tier===2?'a':'p'}">${TIER_NAME[w.tier]}</span>
              <span class="chip r">${h(w.tag||'计算失误')}</span>
              <span>第 ${(w.wrongStep==null?0:w.wrongStep)+1} 步出错</span>
              <span>你的答案：${h(String(w.given[w.wrongStep]||'—'))}</span>
              ${w.grad?'<span class="chip g">已攻克 ✓✓</span>':`<span class="chip ${days<=0?'a':''}">${days<=0?'今天到期':days+' 天后复现'} · 连对 ${w.stage}/2</span>`}
            </div>
          </div>
        </div>
      </div>`}).join(''):`<div class="empty">
        <svg width="54" height="54" viewBox="0 0 24 24" fill="none" stroke="#7b839f" stroke-width="1.5"><path d="M4 5h16v14H4z"/><path d="M8 9h8M8 13h5"/></svg>
        <div>这个筛选条件下没有错题。${App.wf.status==='due'?'今天没有到期的错题，去练新知识点吧！':''}</div>
        <div style="margin-top:12px"><button class="btn ghost sm" data-act="wf-all">查看全部错题</button></div></div>`}
  </div>
  <div class="grid g2" style="margin-top:16px">
    <div class="card"><h3><span class="dot"></span>错题集中在哪些知识点</h3><div class="chart-wrap">${topicItems.length?Chart.hbars(topicItems):'<div class="empty">暂无数据</div>'}</div></div>
    <div class="card"><h3><span class="dot"></span>错因分布（决定补什么）</h3><div class="chart-wrap">${tagItems.length?Chart.hbars(tagItems):'<div class="empty">暂无数据</div>'}</div>
      <p class="tiny muted">“计算失误”练速度与检查；“概念/法则”类必须回讲解卡重学——两种处方完全不同。</p></div>
  </div>`;
}
function bindWrong(){
  $$('[data-wf]').forEach(el=>el.addEventListener('change',()=>{ App.wf[el.dataset.wf]=el.value; render(); }));
  const q=$('[data-wf="q"]');
  if(q) q.addEventListener('input',()=>{ App.wf.q=q.value; const l=wrongList(); clearTimeout(q._t); q._t=setTimeout(()=>{render(); const n=$('[data-wf="q"]'); if(n){n.focus(); n.setSelectionRange(n.value.length,n.value.length);} },350); });
  $$('[data-sel]').forEach(c=>c.addEventListener('click',e=>{ e.stopPropagation(); App.wsel[c.dataset.sel]=c.checked; }));
}
function wrongModal(id){
  const w=S.wrong.find(x=>x.id===id); if(!w) return;
  const t=TMAP[w.topic];
  openModal(h(t.name)+' · 错题详情',`
    <div class="stem">${w.stem}</div>
    ${w.fig?`<div class="figbox" style="margin-bottom:12px">${w.fig}</div>`:''}
    ${w.steps.map((st,i)=>`<div class="stepq ${i===w.wrongStep?'bad firstbad':'ok'}">
      <div class="lab"><span class="n">${i+1}</span><span>${h(st.label)}</span></div>
      <div class="tiny">你的答案：<b style="color:${i===w.wrongStep?'#ff4d5e':'#12b981'}">${h(String(w.given[i]))}</b> · 正确答案：<b>${h(st.kind==='frac'?st.n+'/'+st.d:st.answer)}</b></div>
      ${i===w.wrongStep&&st.hint?`<div class="tiny" style="margin-top:5px;color:#a80f1e">提示：${h(st.hint)}</div>`:''}
    </div>`).join('')}
    <div class="verdict bad" style="margin-top:12px"><h4>正确过程</h4>${w.solution.map((s,i)=>`<div class="solstep"><span class="k">步${i+1}</span><span>${h(s)}</span></div>`).join('')}
      <div class="tagline"><span class="chip r">${h(w.tag||'')}</span><span class="chip">复现进度 ${w.stage}/2</span><span class="chip">${w.grad?'已攻克':new Date(w.next).toLocaleDateString('zh-CN')+' 再次复现'}</span></div>
    </div>
    ${w.figAfter?`<div class="figbox" style="margin-top:12px">${w.figAfter}</div>`:''}
    <div class="row" style="margin-top:14px">
      <button class="btn" data-act="redo-wrong" data-id="${w.id}">做一道变式题</button>
      <button class="btn lime" data-act="grad-wrong" data-id="${w.id}">标记已掌握</button>
      <button class="btn ghost" data-act="open-topic" data-id="${w.topic}">回讲解卡</button>
      <button class="btn ghost" data-act="del-wrong" data-id="${w.id}">删除</button>
    </div>`);
}
function openModal(title,body){
  $('#modalTitle').innerHTML=title; $('#modalBody').innerHTML=body; $('#scrim').classList.add('on');
}
function closeModal(){ $('#scrim').classList.remove('on'); }

/* ================= 测评看板 ================= */
function vBoard(){
  const b5a=bookStat('5a'), b5b=bookStat('5b');
  const tags=tagStats();
  const cells=TOPICS.map(t=>{const m=mastery(t.id);return {t,m}});
  return `
  <h1 class="title">测评看板 · <em>家长一眼看懂哪里漏</em></h1>
  <p class="sub">掌握度 = Σ(难度权重 × 得分 × 时间衰减) ÷ Σ(难度权重 × 时间衰减)；30 天不碰权重减半，防止“虚假掌握”。作答不足 4 题显示未测评。</p>
  <div class="row" style="margin-bottom:16px">
    <button class="btn" data-act="diag">入学诊断卷（18 题）</button>
    <button class="btn ghost" data-act="print-week">${ICON.print} 打印本周周报</button>
    <button class="btn ghost" data-act="export">${ICON.down} 导出学习数据</button>
    <button class="btn ghost" data-act="import">${ICON.up} 导入数据</button>
    <button class="btn ghost sm" data-act="reset">重置全部数据</button>
    ${Store.persistent?'':'<span class="chip a">预览沙箱：数据仅存于本次会话，请下载 HTML 到本地使用</span>'}
  </div>
  <div class="grid g4">
    <div class="card" style="text-align:center">${Chart.ring(b5a||0,140,'五上掌握度',TOPICS.filter(t=>t.book==='5a').length+' 个知识点')}</div>
    <div class="card" style="text-align:center">${Chart.ring(b5b||0,140,'五下掌握度',TOPICS.filter(t=>t.book==='5b').length+' 个知识点')}</div>
    <div class="card" style="text-align:center">${Chart.ring(Math.round(S.wrong.filter(w=>w.grad).length/Math.max(1,S.wrong.length)*100),140,'错题攻克率',S.wrong.length+' 道累计')}</div>
    <div class="card" style="text-align:center">${Chart.ring(Math.min(100,streak()*10),140,'坚持度','连续 '+streak()+' 天')}</div>
  </div>

  <div class="section-h"><h2>掌握度热力图</h2><span>点击任意格子进入讲解卡</span></div>
  ${['5a','5b'].map(b=>`
    <div class="card" style="margin-bottom:14px">
      <h3><span class="dot"></span>${BOOKS[b].name} <span class="tiny muted">${BOOKS[b].tag}</span></h3>
      <div class="heat" style="grid-template-columns:repeat(auto-fill,minmax(132px,1fr))">
        ${cells.filter(c=>c.t.book===b).map(c=>{
          const v=c.m.v, bg=v==null?'#eef0f7':v>=85?'rgba(18,185,129,.22)':v>=70?'rgba(255,176,32,.24)':'rgba(255,77,94,.20)';
          const bd=v==null?'#dfe3f2':v>=85?'#12b981':v>=70?'#ffb020':'#ff4d5e';
          return `<div class="cell" style="background:${bg};border-color:${bd}" data-act="open-topic" data-id="${c.t.id}">
            <div class="pc">${v==null?'—':v+'%'}</div><div class="nm">U${UMAP[c.t.unit].idx} ${h(c.t.name)}</div></div>`}).join('')}
      </div>
    </div>`).join('')}

  <div class="grid g2">
    <div class="card"><h3><span class="dot"></span>五维能力雷达</h3><div class="chart-wrap">${Chart.radar(dimStats(),300)}</div>
      <p class="tiny muted">看是“算不对”还是“想不出”：数与运算低 → 补计算；代数建模低 → 补找等量关系。</p></div>
    <div class="card"><h3><span class="dot"></span>14 天正确率趋势</h3><div class="chart-wrap">${Chart.trend(trendPoints(14))}</div>
      <p class="tiny muted">绿色虚线是 85% 熟练线。曲线持续在线上方，说明这个知识点真的稳了。</p></div>
  </div>

  <div class="grid g2" style="margin-top:16px">
    <div class="card"><h3><span class="dot"></span>错因排行</h3><div class="chart-wrap">${tags.length?Chart.hbars(tags.slice(0,8)):'<div class="empty">暂无错误记录</div>'}</div></div>
    <div class="card"><h3><span class="dot"></span>错题构成</h3>
      <div class="row" style="align-items:center">
        <div>${Chart.donut(Object.keys(TAGS).map((k,i)=>({label:k,v:S.wrong.filter(w=>w.tag===k).length,color:TAGS[k]})).filter(x=>x.v>0),180)}</div>
        <div class="legend2" style="flex-direction:column;flex:1">
          ${Object.keys(TAGS).map(k=>({k,v:S.wrong.filter(w=>w.tag===k).length})).filter(x=>x.v>0).sort((a,b)=>b.v-a.v).slice(0,7).map(x=>`<span><i style="background:${TAGS[x.k]}"></i>${x.k} · ${x.v} 道</span>`).join('')||'<span class="muted">暂无错题</span>'}
        </div>
      </div>
    </div>
  </div>

  <div class="section-h"><h2>单元测评</h2><span>12 题 · 基础:变式:挑战 = 5:4:3 · 交卷即出报告</span></div>
  <div class="grid g3">
    ${UNITS.map(u=>{const st=unitStat(u.id), last=S.tests.filter(t=>t.unit===u.id).slice(-1)[0];return `
      <div class="card">
        <div class="spread"><b>${BOOKS[u.book].name.replace('年级','')} U${u.idx}</b><span class="chip ${st.v==null?'':st.v>=85?'g':st.v>=70?'a':'r'}">${pct(st.v)}</span></div>
        <div style="font-weight:700;margin:6px 0;font-size:14.5px">${h(u.name)}</div>
        <div class="bar ${st.v>=85?'g':st.v>=70?'a':'r'}"><i style="width:${st.v||0}%"></i></div>
        <div class="tiny muted" style="margin:8px 0">${st.covered}/${st.total} 个知识点已测评${last?' · 上次 '+last.score+'/'+last.total+'（'+new Date(last.ts).toLocaleDateString('zh-CN')+'）':''}</div>
        <button class="btn sm" data-act="unit-test" data-id="${u.id}">开始测评</button>
      </div>`}).join('')}
  </div>`;
}

/* ================= 打印 ================= */
function printHTML(html){
  $('#printArea').innerHTML=html;
  window.print();
}
function sheetHead(title,meta){
  return `<div class="p-h"><h1>${h(title)}</h1><div class="meta">${h(meta)}</div></div>`;
}
function printWrong(withAnswers){
  const list=wrongList().slice(0,20);
  if(!list.length){ toast('当前筛选下没有错题可打印'); return; }
  const items=list.map(w=>makeItem(w.topic,Math.min(3,w.tier+ (withAnswers?0:1))));
  let html=`<div class="p-sheet">${sheetHead((withAnswers?'家长答案版 · ':'')+'错题重做卷',S.name+' · '+new Date().toLocaleDateString('zh-CN')+' · 共 '+items.length+' 题')}
    <div style="font-size:10.5pt;color:#555;margin-bottom:10px">说明：题目为原错题的<b>同型变式</b>（换了数字），请写出必要步骤。建议限时 ${items.length*2} 分钟。</div>`;
  items.forEach((it,i)=>{
    html+=`<div class="p-q"><div class="n">${i+1}. [${TIER_NAME[it.tier]}·${TMAP[it.topic].name}]</div><div>${it.stem}</div>
      ${it.fig?`<div class="p-fig">${it.fig}</div>`:''}`;
    if(withAnswers){
      html+=`<div class="p-ans">${it.solution.map((s,k)=>'步'+(k+1)+'：'+h(s)).join('<br>')}<br><b>答案：${it.steps.map(s=>s.kind==='frac'?s.n+'/'+s.d:s.answer).join('；')}</b></div>`;
    } else {
      html+=it.steps.map(s=>`<div style="font-size:10pt;color:#444;margin-top:4px">${h(s.label)}</div><div class="p-line"></div>`).join('');
    }
    html+='</div>';
  });
  html+='</div>';
  printHTML(html);
}
function printWeek(){
  const days=dailyStack(7), tags=tagStats().slice(0,5);
  const weak=TOPICS.map(t=>({t,m:mastery(t.id)})).filter(x=>x.m.v!=null).sort((a,b)=>a.m.v-b.m.v).slice(0,3);
  const done=S.wrong.filter(w=>w.grad&&w.reviews.length&&Date.now()-w.reviews[w.reviews.length-1].ts<7*DAY).length;
  let html=`<div class="p-sheet">${sheetHead('数学学习周报',S.name+' · '+new Date().toLocaleDateString('zh-CN'))}
    <table class="p-tb"><tr><th>本周做题</th><th>做对</th><th>正确率</th><th>攻克错题</th><th>连续学习</th></tr>
    <tr><td>${days.reduce((a,b)=>a+b.ok+b.no,0)}</td><td>${days.reduce((a,b)=>a+b.ok,0)}</td>
    <td>${Math.round(days.reduce((a,b)=>a+b.ok,0)/Math.max(1,days.reduce((a,b)=>a+b.ok+b.no,0))*100)}%</td><td>${done}</td><td>${streak()} 天</td></tr></table>
    <h3 style="margin:14px 0 6px">五上 / 五下 掌握度</h3>
    <table class="p-tb"><tr><th>册次</th><th>掌握度</th><th>已测评知识点</th></tr>
    ${['5a','5b'].map(b=>`<tr><td>${BOOKS[b].name}</td><td>${pct(bookStat(b))}</td><td>${TOPICS.filter(t=>t.book===b&&mastery(t.id).v!=null).length}/${TOPICS.filter(t=>t.book===b).length}</td></tr>`).join('')}</table>
    <h3 style="margin:14px 0 6px">还剩这三个洞（下周重点）</h3>
    <table class="p-tb"><tr><th>知识点</th><th>掌握度</th><th>典型错点</th><th>处方</th></tr>
    ${weak.map(x=>`<tr><td>${h(x.t.name)}</td><td>${x.m.v}%</td><td>${h(x.t.pitfalls[0][0])}</td><td>讲解卡 + 变式 5 题 + 挑战 2 题</td></tr>`).join('')}</table>
    <h3 style="margin:14px 0 6px">主要错因</h3>
    <table class="p-tb"><tr><th>错因</th><th>次数</th></tr>${tags.map(t=>`<tr><td>${h(t.label)}</td><td>${t.v}</td></tr>`).join('')}</table>
    <p style="font-size:10pt;color:#555;margin-top:14px">家长提示：优先解决“概念/法则”类错因，这类错误会连片影响后续单元；“计算失误”类只需每天 5 分钟限时口算。</p>
  </div>`;
  printHTML(html);
}
function printReport(){
  const se=App.session; if(!se) return;
  let html=`<div class="p-sheet">${sheetHead('练习报告 · '+se.title,S.name+' · '+new Date().toLocaleDateString('zh-CN'))}
    <table class="p-tb"><tr><th>题号</th><th>知识点</th><th>难度</th><th>结果</th><th>错因</th></tr>
    ${se.items.map((it,i)=>{const r=se.results[i]||{};return `<tr><td>${i+1}</td><td>${h(TMAP[it.topic].name)}</td><td>${TIER_NAME[it.tier]}</td><td>${r.score>=1?'✔ 正确':r.score===.5?'半对':'✘ 错误'}</td><td>${r.firstBad>=0?h(it.steps[r.firstBad].tag):'—'}</td></tr>`}).join('')}
    </table>
    <h3 style="margin:14px 0 6px">错题重做（变式）</h3>
    ${se.items.filter((it,i)=>se.results[i]&&se.results[i].score<1).map((it,i)=>{
      const v=makeItem(it.topic,it.tier);
      return `<div class="p-q"><div class="n">${i+1}. ${v.stem}</div>${v.fig?`<div class="p-fig">${v.fig}</div>`:''}<div class="p-line"></div><div class="p-line"></div>
        <div class="p-ans">${v.solution.map((s,k)=>'步'+(k+1)+'：'+h(s)).join('<br>')}</div></div>`;
    }).join('')||'<p>本轮全对，无需重做。</p>'}
  </div>`;
  printHTML(html);
}

/* ================= 事件总线 ================= */
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-act]');
  if(!el) return;
  const act=el.dataset.act, id=el.dataset.id;
  if(el.closest('.mrow')&&e.target.matches('input[type=checkbox]')) return;
  switch(act){
    case 'book': App.book=id; go('map'); break;
    case 'go-map': go('map'); break;
    case 'go-wrong': App.wf.status='due'; go('wrong'); break;
    case 'go-board': go('board'); break;
    case 'toggle-unit': App.openUnits[id]=!App.openUnits[id]; render(); break;
    case 'open-topic': closeModal(); go('learn',{topic:id}); break;
    case 'start': startSession('practice',{topic:id,tier:Number(el.dataset.tier)}); break;
    case 'start-rec': { const t=recommend(); const m=mastery(t.id); startSession('practice',{topic:t.id,tier:m.v==null?1:m.v>=80?3:2}); break; }
    case 'unit-test': startSession('test',{unit:id}); break;
    case 'diag': startSession('diag',{}); break;
    case 'opt': { if(App.session&&!App.session.judged){ App.session.answers[el.dataset.i]=el.dataset.v; render(); } break; }
    case 'submit': doSubmit(); break;
    case 'next': nextQ(); break;
    case 'variant': { const se=App.session,it=se.items[se.idx]; const extra=[makeItem(it.topic,it.tier),makeItem(it.topic,Math.min(3,it.tier+1))];
      se.items.splice(se.idx+1,0,...extra); toast('已插入 2 道同类变式题'); nextQ(); break; }
    case 'quit': App.session=null; go('today'); break;
    case 'review-due': { const due=dueWrong().slice(0,8); if(!due.length){toast('今天没有到期错题');break;}
      const items=due.map(w=>{const it=makeItem(w.topic,w.tier); it._wid=w.id; return it;});
      startSession('review',{items}); break; }
    case 'wrong-detail': wrongModal(id); break;
    case 'redo-wrong': { const w=S.wrong.find(x=>x.id===id); closeModal(); const it=makeItem(w.topic,w.tier); it._wid=w.id; startSession('single',{items:[it],title:'错题变式重做'}); break; }
    case 'grad-wrong': { const w=S.wrong.find(x=>x.id===id); w.grad=true; w.stage=2; Store.save(S); closeModal(); render(); toast('已标记为攻克'); break; }
    case 'del-wrong': { const i=S.wrong.findIndex(x=>x.id===id); App.lastDeleted={i,w:S.wrong[i]}; S.wrong.splice(i,1); Store.save(S); closeModal(); render();
      toast('已删除 1 道错题','撤销',()=>{ S.wrong.splice(App.lastDeleted.i,0,App.lastDeleted.w); Store.save(S); render(); }); break; }
    case 'del-sel': { const ids=Object.keys(App.wsel).filter(k=>App.wsel[k]); if(!ids.length){toast('请先勾选错题');break;}
      const backup=S.wrong.slice(); S.wrong=S.wrong.filter(w=>ids.indexOf(w.id)<0); App.wsel={}; Store.save(S); render();
      toast('已删除 '+ids.length+' 道错题','撤销',()=>{ S.wrong=backup; Store.save(S); render(); }); break; }
    case 'sel-all': { const l=wrongList(); const all=l.every(w=>App.wsel[w.id]); l.forEach(w=>App.wsel[w.id]=!all); render(); break; }
    case 'wf-all': App.wf.status='all'; render(); break;
    case 'print-wrong': printWrong(false); break;
    case 'print-answers': printWrong(true); break;
    case 'print-week': printWeek(); break;
    case 'print-report': printReport(); break;
    case 'lab-rand': { const L=App.lab; L.b=R.i(3,12);L.h=R.i(2,10);L.a=R.i(2,8);L.slant=R.i(0,5);L.angle=R.p([90,180,270]);L.theme=R.p(Object.keys(THEMES)); render(); break; }
    case 'lab-reset': App.lab={shape:'par',b:6,h:4,a:3,slant:2,w:3,grid:true,labels:true,cut:false,anim:true,scale:34,theme:'blue',angle:90,unit:'cm',mode:'translate'}; render(); break;
    case 'lab-quiz': labQuiz(); break;
    case 'lab-svg': downloadSVG(); break;
    case 'lab-copy': copySVG(); break;
    case 'export': { const blob=new Blob([JSON.stringify(S,null,2)],{type:'application/json'});
      const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='数学学习数据-'+today()+'.json'; document.body.appendChild(a); a.click(); a.remove(); toast('学习数据已导出'); break; }
    case 'import': { const inp=document.createElement('input'); inp.type='file'; inp.accept='.json';
      inp.onchange=()=>{ const f=inp.files[0]; if(!f) return; const r=new FileReader();
        r.onload=()=>{ try{ const d=JSON.parse(r.result); if(d&&d.attempts){ S=d; Store.save(S); render(); toast('数据已导入'); } else toast('文件格式不正确'); }catch(err){ toast('文件解析失败'); } }; r.readAsText(f); };
      inp.click(); break; }
    case 'reset': openModal('重置全部数据','<p>将清空所有作答记录、错题与测评结果，并重新载入演示数据。此操作不可撤销。</p><div class="row" style="margin-top:14px"><button class="btn pink" data-act="reset-yes">确认重置</button><button class="btn ghost" data-act="close-modal">取消</button></div>'); break;
    case 'reset-yes': Store.clear(); S=seed(); Store.save(S); closeModal(); render(); toast('已重置为演示数据'); break;
    case 'close-modal': closeModal(); break;
  }
});
document.addEventListener('keydown',e=>{ if(e.key==='Escape') closeModal(); });
$('#scrim').addEventListener('click',e=>{ if(e.target.id==='scrim') closeModal(); });
$('#modalClose').addEventListener('click',closeModal);
$('#sndBtn').addEventListener('click',()=>{ S.settings.sound=!S.settings.sound; Store.save(S); if(S.settings.sound) Sfx.play('ok'); render(); });
$$('#tabs button').forEach(b=>b.addEventListener('click',()=>go(b.dataset.page)));

/* ---------------- 启动 ---------------- */
boot();
render();
if(!Store.persistent) setTimeout(()=>toast('预览模式：数据不会长期保存，下载 HTML 到本地即可持久保存'),900);
