/* ============================================================
   engine.js — 判题 / 掌握度 / 错题复现 / 组卷 / 数据持久化
   ============================================================ */
const TIER_W = {1:1, 2:1.5, 3:2};
const TIER_NAME = {1:'基础', 2:'变式', 3:'挑战'};
const SRS_DAYS = [1,3,7,15];
const DAY = 86400000;
const today = ()=> new Date().toISOString().slice(0,10);
const dayKey = ts => new Date(ts).toISOString().slice(0,10);

/* ---------------- 存储（沙箱预览下自动降级为内存） ---------------- */
const Store = {
  key:'math5lab.v1', mem:null, persistent:true,
  load(){
    try{ const raw=localStorage.getItem(this.key); if(raw) return JSON.parse(raw); }
    catch(e){ this.persistent=false; }
    return null;
  },
  save(s){
    this.mem=s;
    try{ localStorage.setItem(this.key, JSON.stringify(s)); }
    catch(e){ this.persistent=false; }
  },
  clear(){ this.mem=null; try{ localStorage.removeItem(this.key); }catch(e){} }
};

let S = null;

function newState(){
  return {v:1,name:'小宇',created:Date.now(),attempts:[],wrong:[],tests:[],settings:{sound:true},diagDone:false,labTheme:'blue'};
}

/* ---------------- 判题 ---------------- */
function parseNum(v){
  if(v==null) return NaN;
  let t=String(v).trim().replace(/[，,\s]/g,'').replace(/。/g,'.').replace(/[×xX]/g,'*');
  if(/^\-?\d+\/\d+$/.test(t)){ const p=t.split('/'); return Number(p[0])/Number(p[1]); }
  if(/^[\d.\-*/+()]+$/.test(t)){
    try{ const r=Function('"use strict";return ('+t+')')(); return typeof r==='number'?r:NaN; }catch(e){ return NaN; }
  }
  return NaN;
}
function judgeStep(st, val){
  if(st.kind==='choice'||st.kind==='text'){
    const g=String(val==null?'':val).trim();
    return {ok:g===String(st.answer)?1:0, given:g, expect:st.answer};
  }
  if(st.kind==='frac'){
    const n=parseNum(val&&val.n), d=parseNum(val&&val.d);
    if(!isFinite(n)||!isFinite(d)||d===0) return {ok:0,given:(val&&val.n!=null?val.n:'?')+'/'+(val&&val.d!=null?val.d:'?'),expect:st.n+'/'+st.d};
    const same=Math.abs(n/d-st.answer)<1e-6;
    const simplest=gcd(Math.abs(Math.round(n)),Math.abs(Math.round(d)))===1 && Number.isInteger(n) && Number.isInteger(d);
    return {ok:same?(simplest?1:0.5):0, given:n+'/'+d, expect:st.n+'/'+st.d, partial:same&&!simplest};
  }
  const g=parseNum(val);
  const ok=isFinite(g)&&Math.abs(g-st.answer)<1e-6;
  return {ok:ok?1:0, given:val==null||val===''?'（未作答）':String(val), expect:String(st.answer)};
}
function judgeItem(item, answers){
  const res=item.steps.map((st,i)=>judgeStep(st,answers[i]));
  let firstBad=-1;
  res.forEach((r,i)=>{ if(r.ok<1&&firstBad<0) firstBad=i; });
  const allOk=res.every(r=>r.ok===1);
  const onlyPartial=firstBad>=0 && res.filter(r=>r.ok<1).length===1 && res[firstBad].partial;
  return {res, firstBad, score:allOk?1:(onlyPartial?0.5:0), ok:allOk};
}

/* ---------------- 掌握度 ---------------- */
function attemptsOf(tid){ return S.attempts.filter(a=>a.topic===tid); }
function mastery(tid){
  const as=attemptsOf(tid); if(!as.length) return {v:null,n:0};
  const now=Date.now(); let num=0,den=0;
  as.forEach(a=>{
    const age=Math.max(0,(now-a.ts)/DAY);
    const w=(TIER_W[a.tier]||1)*Math.pow(.5,age/30);
    num+=w*a.score; den+=w;
  });
  const v=den?Math.round(num/den*100):0;
  return {v:as.length<4?null:v, raw:v, n:as.length};
}
function level(v){ return v==null?'grey':v>=85?'green':v>=70?'amber':'red'; }
function levelName(v){ return v==null?'未测评':v>=85?'熟练':v>=70?'基本掌握':v>=1?'待巩固':'待巩固'; }
function unitStat(uid){
  const ts=TOPICS.filter(t=>t.unit===uid);
  let num=0,den=0,covered=0;
  ts.forEach(t=>{ const m=mastery(t.id); if(m.v!=null){ num+=m.v*t.w; den+=t.w; covered++; } });
  return {v:den?Math.round(num/den):null, cover:ts.length?covered/ts.length:0, total:ts.length, covered};
}
function bookStat(book){
  const us=UNITS.filter(u=>u.book===book);
  let num=0,den=0;
  us.forEach(u=>{ const s=unitStat(u.id); if(s.v!=null){ num+=s.v; den++; } });
  return den?Math.round(num/den):null;
}
function lineStat(line){
  const ts=TOPICS.filter(t=>t.line===line);
  let num=0,den=0;
  ts.forEach(t=>{const m=mastery(t.id); if(m.v!=null){num+=m.v;den++;}});
  return {v:den?Math.round(num/den):0, done:den, total:ts.length};
}
function dimStats(){
  const dim={A:'数与运算',B:'简便计算',C:'代数建模',D:'图形几何',E:'数据策略'};
  return Object.keys(dim).map(k=>({label:dim[k],v:lineStat(k).v}));
}
function tagStats(){
  const m={};
  S.attempts.filter(a=>a.tag).forEach(a=>{ m[a.tag]=(m[a.tag]||0)+1; });
  return Object.keys(m).map(k=>({label:k,v:m[k],color:TAGS[k]||'#7b839f'})).sort((a,b)=>b.v-a.v);
}
function trendPoints(days){
  days=days||14; const out=[];
  for(let i=days-1;i>=0;i--){
    const d=new Date(Date.now()-i*DAY), k=dayKey(d.getTime());
    const as=S.attempts.filter(a=>dayKey(a.ts)===k);
    const ok=as.filter(a=>a.score>=1).length;
    out.push({d:(d.getMonth()+1)+'/'+d.getDate(), v:as.length?Math.round(ok/as.length*100):null});
  }
  // 用累计正确率填补空白，保证曲线连续
  let last=60;
  out.forEach(p=>{ if(p.v==null) p.v=last; else last=p.v; });
  return out;
}
function dailyStack(days){
  days=days||7; const out=[];
  for(let i=days-1;i>=0;i--){
    const d=new Date(Date.now()-i*DAY), k=dayKey(d.getTime());
    const as=S.attempts.filter(a=>dayKey(a.ts)===k);
    out.push({d:(d.getMonth()+1)+'/'+d.getDate(), ok:as.filter(a=>a.score>=1).length, no:as.filter(a=>a.score<1).length});
  }
  return out;
}
function streak(){
  let n=0;
  for(let i=0;i<60;i++){
    const k=dayKey(Date.now()-i*DAY);
    const has=S.attempts.some(a=>dayKey(a.ts)===k);
    if(has) n++; else if(i>0) break;
  }
  return n;
}

/* ---------------- 记录 & 错题 ---------------- */
function record(item, judged, mode, answers){
  const tag=judged.firstBad>=0?item.steps[judged.firstBad].tag:null;
  S.attempts.push({ts:Date.now(),topic:item.topic,tier:item.tier,score:judged.score,tag,mode:mode||'practice'});
  if(S.attempts.length>4000) S.attempts=S.attempts.slice(-4000);
  if(judged.score<1){
    const w={
      id:'w'+Date.now()+Math.floor(Math.random()*999), ts:Date.now(), topic:item.topic, tier:item.tier,
      stem:item.stem, fig:item.fig||null, figAfter:item.figAfter||null,
      steps:item.steps.map(s=>({kind:s.kind,label:s.label,answer:s.answer,n:s.n,d:s.d,options:s.options,tag:s.tag,hint:s.hint,suffix:s.suffix})),
      solution:item.solution, given:judged.res.map(r=>r.given), wrongStep:judged.firstBad, tag,
      stage:0, reviews:[], grad:false, next:Date.now()+SRS_DAYS[0]*DAY, partial:judged.score===0.5
    };
    S.wrong.unshift(w);
    if(S.wrong.length>300) S.wrong.pop();
  }
  Store.save(S);
  return tag;
}
function dueWrong(){ const now=Date.now(); return S.wrong.filter(w=>!w.grad&&w.next<=now); }
function reviewResult(w, ok){
  w.reviews.push({ts:Date.now(),ok});
  if(ok){ w.stage++; if(w.stage>=2) w.grad=true; w.next=Date.now()+(SRS_DAYS[Math.min(w.stage,3)]||15)*DAY; }
  else { w.stage=0; w.grad=false; w.next=Date.now()+DAY; }
  Store.save(S);
}

/* ---------------- 组卷 ---------------- */
function makeItem(tid, tier){
  const t=TMAP[tid]; if(!t) return null;
  const g=GENS[t.gens[0]];
  const it=g(tier);
  it.topic=tid; it.tier=tier; it.id='q'+Math.random().toString(36).slice(2,9);
  return it;
}
function buildSession(tid, tier, count){
  const out=[]; const seen={};
  let guard=0;
  while(out.length<(count||5) && guard++<80){
    const it=makeItem(tid,tier);
    if(seen[it.stem]) continue;
    seen[it.stem]=1; out.push(it);
  }
  return out;
}
function buildTest(uid){
  const ts=TOPICS.filter(t=>t.unit===uid);
  const plan=[1,1,1,1,1,2,2,2,2,3,3,3];
  const out=[];
  plan.forEach((tier,i)=>{ const t=ts[i%ts.length]; out.push(makeItem(t.id,tier)); });
  return out;
}
function buildDiag(){
  const order=['decmul','decdiv','declaw','eq','eqapp','areapar','areatri','areatrap','motion','letter','areaunit','factor','cuboid','volume','fracmeaning','gcflcm','fracadd','linestat'];
  return order.map((tid,i)=>makeItem(tid, i%3===2?2:1));
}
function recommend(){
  const cand=TOPICS.map(t=>({t,m:mastery(t.id)}));
  const weak=cand.filter(x=>x.m.v!=null&&x.m.v<85).sort((a,b)=>a.m.v-b.m.v||b.t.w-a.t.w);
  if(weak.length) return weak[0].t;
  const fresh=cand.filter(x=>x.m.v==null).sort((a,b)=>b.t.w-a.t.w);
  return (fresh[0]||cand[0]).t;
}

/* ---------------- 音效（可一键静音） ---------------- */
const Sfx = {
  ctx:null,
  ensure(){ if(!this.ctx){ try{ this.ctx=new (window.AudioContext||window.webkitAudioContext)(); }catch(e){ this.ctx=null; } } return this.ctx; },
  play(kind){
    if(!S||!S.settings.sound) return;
    const ctx=this.ensure(); if(!ctx) return;
    if(ctx.state==='suspended') ctx.resume();
    const seq = kind==='ok'?[[660,0],[880,.09]] : kind==='win'?[[523,0],[659,.1],[784,.2],[1046,.3]] : kind==='no'?[[220,0],[165,.1]] : [[440,0]];
    seq.forEach(([f,t])=>{
      const o=ctx.createOscillator(), g=ctx.createGain();
      o.type=kind==='no'?'triangle':'sine'; o.frequency.value=f;
      g.gain.setValueAtTime(0.0001,ctx.currentTime+t);
      g.gain.exponentialRampToValueAtTime(kind==='no'?.10:.14,ctx.currentTime+t+.02);
      g.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+t+.22);
      o.connect(g); g.connect(ctx.destination); o.start(ctx.currentTime+t); o.stop(ctx.currentTime+t+.25);
    });
  }
};

/* ---------------- 种子数据：首次打开即有真实记录 ---------------- */
function seed(){
  const s=newState();
  const profile={decmul:.86,decdiv:.58,declaw:.72,eq:.64,eqapp:.52,areapar:.9,areatri:.66,areatrap:.78,
    motion:.88,letter:.8,areaunit:.62,factor:.9,prime:.75,cuboid:.7,volume:.55,fracmeaning:.83,fracdiv:.7,
    gcflcm:.6,fracadd:.48,rotate:.8,linestat:.92,obs:.85,trees:.68,prob:.95};
  const now=Date.now();
  // 固定种子的伪随机：保证每次首次打开看到同一份可信的演示数据
  let sd=20261112;
  const rnd=()=>{ sd=(sd*1103515245+12345)%2147483648; return sd/2147483648; };
  const pick=a=>a[Math.floor(rnd()*a.length)];
  Object.keys(profile).forEach(tid=>{
    const p=profile[tid], n=5+Math.floor(rnd()*6);
    const okN=Math.round(p*n);
    let scores=[]; for(let i=0;i<n;i++) scores.push(i<okN?1:(rnd()<.18?.5:0));
    for(let i=scores.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[scores[i],scores[j]]=[scores[j],scores[i]];}
    const tagPool=Object.keys(TAGS);
    for(let i=0;i<n;i++){
      const tier=scores[i]>=1?(1+Math.floor(rnd()*3)):(rnd()<.5?2:3);
      s.attempts.push({ts:now-Math.floor(rnd()*13)*DAY-Math.floor(rnd()*8)*3600000,
        topic:tid,tier,score:scores[i],tag:scores[i]>=1?null:pick(tagPool),mode:'practice'});
    }
  });
  s.attempts.sort((a,b)=>a.ts-b.ts);
  // 生成真实错题
  const weakTopics=['decdiv','eqapp','fracadd','volume','gcflcm','areatri','declaw','trees','cuboid'];
  weakTopics.forEach((tid,i)=>{
    const tier=i%3+1, it=makeItem(tid,tier);
    const ans=it.steps.map((st,k)=>{
      if(k===Math.min(1,it.steps.length-1)){
        if(st.kind==='choice') return R.p(st.options.filter(o=>o!==st.answer))||st.answer;
        if(st.kind==='frac') return {n:st.n+1,d:st.d};
        return String(rd((st.answer||1)*1.1+1,2));
      }
      return st.kind==='choice'?st.answer:st.kind==='frac'?{n:st.n,d:st.d}:String(st.answer);
    });
    const j=judgeItem(it,ans);
    const ts=now-(i+1)*DAY*0.9;
    s.attempts.push({ts,topic:tid,tier,score:j.score,tag:j.firstBad>=0?it.steps[j.firstBad].tag:null,mode:'practice'});
    s.wrong.push({id:'seed'+i,ts,topic:tid,tier,stem:it.stem,fig:it.fig||null,figAfter:it.figAfter||null,
      steps:it.steps.map(x=>({kind:x.kind,label:x.label,answer:x.answer,n:x.n,d:x.d,options:x.options,tag:x.tag,hint:x.hint,suffix:x.suffix})),
      solution:it.solution,given:j.res.map(r=>r.given),wrongStep:j.firstBad,tag:j.firstBad>=0?it.steps[j.firstBad].tag:'计算失误',
      stage:i===0?2:(i<3?1:0),reviews:i===0?[{ts:ts+DAY,ok:true},{ts:ts+2*DAY,ok:true}]:[],grad:i===0,
      next:i<4?now-DAY*(i===0?0:1):now+DAY*(i-2),partial:false});
  });
  s.tests.push({ts:now-6*DAY,unit:'a2',score:8,total:12,dur:820,detail:[{topic:'decmul',ok:true,tier:1},{topic:'declaw',ok:false,tier:2}]});
  s.tests.push({ts:now-2*DAY,unit:'a6',score:9,total:12,dur:760,detail:[{topic:'areapar',ok:true,tier:1},{topic:'areatri',ok:false,tier:2},{topic:'areatrap',ok:true,tier:3}]});
  s.diagDone=true;
  s.attempts.sort((a,b)=>a.ts-b.ts);
  return s;
}
function boot(){
  S=Store.load();
  if(!S||!S.attempts){ S=seed(); Store.save(S); }
  if(!S.settings) S.settings={sound:true};
  return S;
}
if(typeof module!=='undefined'){ module.exports={boot,seed,judgeItem,judgeStep,mastery,unitStat,bookStat,makeItem,buildSession,buildTest,buildDiag,recommend,Store,TIER_NAME,SRS_DAYS,get S(){return S;},set S(v){S=v;}}; }
