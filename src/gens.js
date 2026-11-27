/* ============================================================
   gens.js — 参数化出题引擎：每个知识点 3 个难度层
   tier 1 基础 · tier 2 变式 · tier 3 挑战
   ============================================================ */
const R = {
  i:(a,b)=>a+Math.floor(Math.random()*(b-a+1)),
  p:a=>a[Math.floor(Math.random()*a.length)],
  shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
};
const gcd=(a,b)=>b?gcd(b,a%b):a;
const lcm=(a,b)=>a/gcd(a,b)*b;
const rd=(v,k)=>{const m=Math.pow(10,k==null?4:k);return Math.round(v*m)/m;};
const dec=(v)=>String(rd(v,6));
function simp(n,d){const g=gcd(Math.abs(n),Math.abs(d))||1;return [n/g,d/g];}
function fstr(n,d){const s=simp(n,d);return s[1]===1?String(s[0]):s[0]+'/'+s[1];}
/* step 构造器 */
const N=(label,answer,tag,hint,suffix)=>({kind:'num',label,answer:rd(answer,6),tag,hint,suffix:suffix||''});
const F=(label,n,d,tag,hint)=>({kind:'frac',label,n:simp(n,d)[0],d:simp(n,d)[1],answer:rd(n/d,8),tag,hint});
const K=(label,options,answer,tag,hint)=>({kind:'choice',label,options,answer,tag,hint});
const X=(label,answer,tag,hint)=>({kind:'text',label,answer,tag,hint});
function uniqOpts(correct,cands){
  const out=[String(correct)];
  cands.map(String).forEach(c=>{ if(out.indexOf(c)<0&&out.length<4) out.push(c); });
  const filler=['无法确定','以上都不对','题目信息不足','不需要这一步'];
  for(const f of filler){ if(out.length>=4) break; if(out.indexOf(f)<0) out.push(f); }
  return R.shuffle(out);
}

const GENS = {
/* ---------------- 观察物体 ---------------- */
g_obs(t){
  const rows=t===1?2:R.i(2,3), cols=t===1?2:R.i(2,3);
  const g=[]; for(let r=0;r<rows;r++){const row=[];for(let c=0;c<cols;c++)row.push(R.i(1,t===3?3:2));g.push(row);}
  if(t===3){ g[0][0]=3; }
  const total=g.flat().reduce((a,b)=>a+b,0);
  const colMax=g[0].map((_,c)=>Math.max(...g.map(r=>r[c])));
  const rowMax=g.map(r=>Math.max(...r));
  const top=g.flat().filter(v=>v>0).length;
  const opts=(arr)=>R.shuffle([arr.join('、'),arr.map(v=>v+1).join('、'),arr.slice().reverse().join('、'),arr.map(v=>Math.max(1,v-1)).join('、')].filter((v,i,a)=>a.indexOf(v)===i).slice(0,4));
  const correct=colMax.join('、');
  const os=opts(colMax); if(os.indexOf(correct)<0) os[0]=correct;
  const steps=[
    K('从正面看，从左到右每一列的高度分别是（单位：个小正方体）',R.shuffle(os),correct,'空间想象','正面看：每一列取该列的最高层数'),
    N('从上面看，能看到几个小正方形？',top,'空间想象','上面看只看占了几个位置，与高度无关'),
    N('这堆小正方体一共有多少个？',total,'空间想象','把每个位置的层数加起来')
  ];
  if(t>=2) steps.splice(1,0,K('从左面看，从前往后每一排的高度分别是',R.shuffle(opts(rowMax)),rowMax.join('、'),'空间想象','左面看：每一排取该排的最高层数'));
  return {stem:'下面的立体图形由相同的小正方体搭成，按要求回答。',fig:Fig.views({grid:g,show:[]}),
    figAfter:Fig.views({grid:g,show:['front','left','top']}),steps,
    solution:['每列最高层数：'+colMax.join('、'),'每排最高层数：'+rowMax.join('、'),'底面占 '+top+' 个位置','总个数 = '+g.flat().join(' + ')+' = '+total]};
},
g_obs3(t){
  const g=t===1?[[2,1],[1,1]]:[[R.i(1,3),R.i(1,2)],[R.i(1,2),R.i(1,3)]];
  const total=g.flat().reduce((a,b)=>a+b,0);
  const top=g.flat().filter(v=>v>0).length;
  const colMax=g[0].map((_,c)=>Math.max(...g.map(r=>r[c])));
  const minCount=top+colMax.reduce((a,b)=>a+(b-1),0);
  const steps=[
    N('从上面看有 '+top+' 个位置，从正面看每列高度分别是 '+colMax.join('、')+'。搭成这样的图形，最少需要多少个小正方体？',minCount,'空间想象','每列只要有一摞达到该列高度，其余位置放 1 个即可'),
    N('按图中给出的摆法，一共用了多少个小正方体？',total,'空间想象','逐列相加')
  ];
  if(t===3) steps.push(K('只根据“从正面看”的一个视图，能确定唯一的摆法吗？',['能，只有一种','不能，可能有多种','不能，一定有两种','无法判断'],'不能，可能有多种','空间想象','一个方向的视图不能确定摆法'));
  return {stem:'根据三视图研究这堆小正方体。',fig:Fig.views({grid:g,show:['front','top']}),figAfter:Fig.views({grid:g,show:['front','left','top']}),
    steps,solution:['底面位置数 = '+top,'每列高度 = '+colMax.join('、'),'最少个数 = '+top+' + '+colMax.map(v=>'('+(v-1)+')').join('+')+' = '+minCount,'图示摆法共 '+total+' 个']};
},
/* ---------------- 小数乘法 ---------------- */
g_decmul(t){
  let a,b,da,db;
  if(t===1){ a=R.i(2,19)/10; da=1; b=R.i(3,9); db=0; }
  else if(t===2){ a=R.i(11,99)/100; da=2; b=R.i(11,29)/10; db=1; }
  else { a=R.i(105,499)/100; da=2; b=R.i(15,45)/10; db=1; }
  const A=Math.round(a*Math.pow(10,da)), B=Math.round(b*Math.pow(10,db));
  const prod=A*B, digits=da+db, ans=rd(prod/Math.pow(10,digits),8);
  const steps=[
    N('先按整数乘法算：'+A+' × '+B+' = ?',prod,'计算失误','把小数看成整数，先算出整数积'),
    N('两个因数一共有几位小数？',digits,'小数点位置','分别数每个因数的小数位数再相加'),
    N('所以 '+dec(a)+' × '+dec(b)+' = ?',ans,'小数点位置','从整数积右边起数出 '+digits+' 位，点上小数点')
  ];
  if(t===3) steps.push(K('积与第一个因数 '+dec(a)+' 相比',b>1?['积更大','积更小','一样大','无法比较']:['积更小','积更大','一样大','无法比较'],b>1?'积更大':'积更小','概念·计数单位','乘大于 1 的数积变大，乘小于 1 的数积变小'));
  return {stem:'计算 <span class="hl">'+dec(a)+' × '+dec(b)+'</span>，把过程补全。',
    fig:t===1?Fig.decGrid({cols:10,rows:10,cw:Math.min(1,a),ch:Math.min(1,b/10),result:''}):null,
    steps,solution:['整数乘法：'+A+'×'+B+'='+prod,'小数位数：'+da+'+'+db+'='+digits+' 位','点小数点：'+prod+' → '+ans,'结果：'+dec(a)+'×'+dec(b)+'='+ans]};
},
g_declaw(t){
  let stem,steps,sol,law,ans,mid;
  if(t===1){
    const a=R.p([2.5,1.25,.5,.25]), k=a===2.5?4:a===1.25?8:a===.5?2:4, c=R.i(3,9)/10;
    mid=a*k; ans=rd(mid*c,6); law='乘法交换律和结合律';
    stem='用简便方法计算：<span class="hl">'+a+' × '+c+' × '+k+'</span>';
    steps=[K('应该先把哪两个数相乘？',uniqOpts(a+' 和 '+k,[a+' 和 '+c,c+' 和 '+k,'按从左到右的顺序算']),a+' 和 '+k,'运算律误用','找“凑整好朋友”'),
      N(a+' × '+k+' = ?',mid,'计算失误','凑成整数'),N('最后结果 = ?',ans,'计算失误',mid+' × '+c)];
    sol=['交换位置：'+a+'×'+k+'×'+c,'先算 '+a+'×'+k+'='+mid,'再算 '+mid+'×'+c+'='+ans];
  } else if(t===2){
    const c=R.p([.4,.5,.8,2.5]), b=R.i(2,6), a=100;
    ans=rd((a+b)*c,6); mid=rd(a*c,6); law='乘法分配律';
    stem='用简便方法计算：<span class="hl">(' + a + ' + ' + b + ') × ' + c + '</span>';
    steps=[K('用哪条运算定律？',['乘法分配律','乘法结合律','加法结合律','乘法交换律'],'乘法分配律','运算律误用','两个数的和乘一个数'),
      N(a+' × '+c+' = ?',mid,'计算失误','先算整百数'),N('结果 = ?',ans,'运算律误用','别漏乘 '+b+'×'+c+'='+rd(b*c,6))];
    sol=['分配律：'+a+'×'+c+' + '+b+'×'+c,'= '+mid+' + '+rd(b*c,6),'= '+ans];
  } else {
    const a=R.p([2.5,1.25,.5]), b=R.p([9.9,10.1,99]);
    ans=rd(a*b,6); const base=b<10?10:(b<11?10:100), diff=rd(b-base,6);
    law='乘法分配律'; mid=rd(a*base,6);
    stem='用简便方法计算：<span class="hl">'+a+' × '+b+'</span>';
    steps=[K('把 '+b+' 拆成什么最方便？',[base+(diff<0?' − ':' + ')+Math.abs(diff),base+' × '+Math.abs(diff),b+' + 1','不用拆'],base+(diff<0?' − ':' + ')+Math.abs(diff),'运算律误用','拆成整十整百再加减'),
      N(a+' × '+base+' = ?',mid,'计算失误',''),N('结果 = ?',ans,'运算律误用','注意是'+(diff<0?'减':'加')+' '+rd(Math.abs(diff)*a,6))];
    sol=[b+' = '+base+(diff<0?'−':'+')+Math.abs(diff),'分配律：'+a+'×'+base+(diff<0?'−':'+')+a+'×'+Math.abs(diff),'= '+mid+(diff<0?'−':'+')+rd(Math.abs(diff)*a,6)+' = '+ans];
  }
  return {stem,steps,solution:sol,fig:t===1?Fig.segDiagram({rows:[{label:'凑整',parts:1,value:String(mid)},{label:'再乘',parts:1,value:String(ans)}],total:law}):null};
},
/* ---------------- 小数除法 ---------------- */
g_decdiv(t){
  let a,b,ans,steps,sol,A,B,k;
  if(t===1){
    b=R.i(2,9); ans=R.i(11,49)/10; a=rd(ans*b,6);
    steps=[N(dec(a)+' ÷ '+b+' = ?',ans,'计算失误','按整数除法算，商的小数点与被除数的小数点对齐'),
      K('商的小数点应该点在哪里？',['与被除数的小数点对齐','与被除数末位对齐','随便点','点在最后'],'与被除数的小数点对齐','小数点位置','除数是整数时，商的小数点与被除数对齐')];
    sol=[dec(a)+'÷'+b+'：先算 '+Math.round(a*10)+'÷'+b+'='+Math.round(ans*10),'商的小数点与被除数对齐 → '+ans];
    return {stem:'计算 <span class="hl">'+dec(a)+' ÷ '+b+'</span>',steps,solution:sol,fig:null};
  }
  const db=t===2?1:2;
  b=R.i(2,db===1?9:19)/Math.pow(10,db);
  ans=t===3?R.p([R.i(10,40),R.i(101,120)/10,R.i(20,60)]):R.i(3,29);
  a=rd(ans*b,6); k=Math.pow(10,db);
  A=Math.round(a*k); B=Math.round(b*k);
  steps=[
    N('除数 '+dec(b)+' 扩大 '+k+' 倍变成整数，是多少？',B,'法则记错','除数有几位小数就乘 10 的几次方'),
    N('被除数 '+dec(a)+' 也要扩大 '+k+' 倍，是多少？',A,'小数点位置','位数不够时用 0 补足'),
    N('商 = ?',ans,'计算失误',A+' ÷ '+B)
  ];
  if(t===3) steps.push(N('验算：商 × 原除数 = ?',rd(ans*b,6),'计算失误','商×除数应等于被除数'));
  sol=['除数扩大：'+dec(b)+'×'+k+'='+B,'被除数同倍扩大：'+dec(a)+'×'+k+'='+A,'整数除法：'+A+'÷'+B+'='+ans,'验算：'+ans+'×'+dec(b)+'='+dec(a)];
  return {stem:'计算 <span class="hl">'+dec(a)+' ÷ '+dec(b)+'</span>，把转化过程写完整。',
    fig:Fig.divModel({total:dec(a),per:dec(b),hideCount:true}),figAfter:Fig.divModel({total:dec(a),per:dec(b)}),steps,solution:sol};
},
g_approx(t){
  if(t===1){
    const v=R.i(100,999)/100, r1=rd(Math.round(v*10)/10,1);
    return {stem:'把 <span class="hl">'+v+'</span> 保留一位小数。',fig:Fig.numberLine({from:Math.floor(v),to:Math.floor(v)+1,step:.1,major:1,marks:[{v:v,t:String(v)}]}),
      steps:[N('百分位上的数字是几？',Math.round(v*100)%10,'法则记错','小数点后第二位'),
        K('应该',['四舍（舍去）','五入（进 1）','都舍去','都进 1'],(Math.round(v*100)%10)>=5?'五入（进 1）':'四舍（舍去）','法则记错','满 5 进 1'),
        N('保留一位小数约是',r1,'法则记错','注意用 ≈')],
      solution:['百分位是 '+(Math.round(v*100)%10),(Math.round(v*100)%10)>=5?'满 5 向前一位进 1':'不满 5 直接舍去',v+' ≈ '+r1]};
  }
  const per=R.p([2.5,1.8,.6,4.5]), n=R.i(7,19), total=rd(per*n,4);
  const up=Math.ceil(rd(total/per,6)), mode=t===2?'进一':'去尾';
  const need=t===2?Math.ceil(rd(total/per,6)):Math.floor(rd(total/per,6));
  const ctx=t===2?['每个油桶最多装 '+per+' kg，要把 '+total+' kg 油全部装完','个油桶']:['每个礼盒需要 '+per+' m 丝带，现有 '+total+' m 丝带','个礼盒'];
  const q=rd(total/per,6);
  return {stem:ctx[0]+'，至少需要/最多能做多少'+ctx[1]+'？',
    steps:[N('先算 '+total+' ÷ '+per+' = ?',q,'计算失误',''),
      K('这种情况应该用',['进一法（一律进 1）','去尾法（直接舍去）','四舍五入','随便取整'],t===2?'进一法（一律进 1）':'去尾法（直接舍去）','审题漏条件',t===2?'剩下的油也要装，所以要多加一个桶':'剩下的丝带不够做一个礼盒'),
      N('答案是',need,'审题漏条件','结合生活实际取整',' '+ctx[1])],
    solution:[total+'÷'+per+'='+dec(q),t===2?'还有剩余，必须再准备一个 → 进一法':'剩余不够做一件 → 去尾法','答：'+need+' '+ctx[1]]};
},
/* ---------------- 图形的运动 ---------------- */
g_motion(t){
  const n=12, sh=[[2,2],[5,2],[5,4],[2,4]];
  if(t===1){
    const dx=R.i(2,5),dy=R.i(1,4);
    const p=R.p(sh), out=[p[0]+dx,p[1]+dy];
    return {stem:'把长方形先向右平移 '+dx+' 格，再向上平移 '+dy+' 格。点 A('+p[0]+', '+p[1]+') 平移后的位置是？',
      fig:Fig.motion({mode:'translate',dx,dy,n,shape:sh,hideOut:true}),
      figAfter:Fig.motion({mode:'translate',dx,dy,n,shape:sh}),
      steps:[N('平移后 A′ 的横坐标（列）',out[0],'空间想象','向右平移列数增加'),N('平移后 A′ 的纵坐标（行）',out[1],'空间想象','向上平移行数增加'),
        K('平移后图形的形状和大小',['不变','变大','变小','可能改变'],'不变','概念·计数单位','平移只改变位置')],
      solution:['向右 '+dx+' 格：'+p[0]+'+'+dx+'='+out[0],'向上 '+dy+' 格：'+p[1]+'+'+dy+'='+out[1],'A′('+out[0]+', '+out[1]+')，形状大小不变']};
  }
  if(t===2){
    const ax=7, p=R.p(sh), out=[2*ax-p[0],p[1]];
    return {stem:'以直线 x = '+ax+' 为对称轴，画出长方形的轴对称图形。点 ('+p[0]+', '+p[1]+') 的对应点坐标是？',
      fig:Fig.motion({mode:'reflect',axis:ax,n,shape:sh,hideOut:true}),
      figAfter:Fig.motion({mode:'reflect',axis:ax,n,shape:sh}),
      steps:[N('这个点到对称轴的距离是几格？',ax-p[0],'空间想象','用对称轴的列数减去点的列数'),
        N('对应点的横坐标',out[0],'空间想象','在对称轴另一侧同样格数处'),N('对应点的纵坐标',out[1],'空间想象','轴对称时上下位置不变')],
      solution:['到对称轴距离 = '+ax+'−'+p[0]+' = '+(ax-p[0])+' 格','对应点横坐标 = '+ax+'+'+(ax-p[0])+' = '+out[0],'纵坐标不变 = '+out[1]]};
  }
  const cx=6,cy=6,dir=R.p(['cw','ccw']),p=[3,6];
  const v=[p[0]-cx,p[1]-cy];
  const out=dir==='cw'?[cx+v[1],cy-v[0]]:[cx-v[1],cy+v[0]];
  return {stem:'把图形绕点 O(6, 6) '+(dir==='cw'?'顺':'逆')+'时针旋转 90°。原来在 O 左边 3 格的点 ('+p[0]+', '+p[1]+')，旋转后到了哪里？',
    fig:Fig.motion({mode:'rotate',cx,cy,angle:90,dir,n,shape:[[3,6],[6,6],[6,8],[4,8]],hideOut:true}),
    figAfter:Fig.motion({mode:'rotate',cx,cy,angle:90,dir,n,shape:[[3,6],[6,6],[6,8],[4,8]]}),
    steps:[K('旋转方向是',['顺时针','逆时针'],dir==='cw'?'顺时针':'逆时针','空间想象','与时针转动方向一致的是顺时针'),
      N('旋转后该点的横坐标',out[0],'空间想象','先想这条边转到了哪个方向'),N('旋转后该点的纵坐标',out[1],'空间想象','到 O 的距离仍是 3 格'),
      K('旋转前后，对应点到 O 的距离',['相等','变大','变小','不一定'],'相等','概念·计数单位','旋转不改变形状大小')],
    solution:['原边方向：O 向左 3 格',(dir==='cw'?'顺时针':'逆时针')+'转 90° 后变成 O 向'+(dir==='cw'?'上':'下')+' 3 格','新坐标 ('+out[0]+', '+out[1]+')']};
},
g_rotate(t){
  const cx=6,cy=6,ang=t===3?180:90,dir=R.p(['cw','ccw']);
  const sh=[[6,6],[9,6],[9,8],[6,8]];
  const rot=p=>{const x=p[0]-cx,y=p[1]-cy;if(ang===180)return [cx-x,cy-y];return dir==='cw'?[cx+y,cy-x]:[cx-y,cy+x];};
  const p=sh[1],out=rot(p);
  return {stem:'把长方形绕点 O(6, 6) '+(ang===180?'旋转 180°':(dir==='cw'?'顺':'逆')+'时针旋转 90°')+'。顶点 ('+p[0]+', '+p[1]+') 的对应点坐标是？',
    fig:Fig.motion({mode:'rotate',cx,cy,angle:ang,dir,n:12,shape:sh,hideOut:true}),
    figAfter:Fig.motion({mode:'rotate',cx,cy,angle:ang,dir,n:12,shape:sh}),
    steps:[N('该点到 O 的水平距离是几格？',p[0]-cx,'空间想象','先看这条边原来朝哪个方向'),
      N('对应点的横坐标',out[0],'空间想象','旋转后这条边指向新的方向'),N('对应点的纵坐标',out[1],'空间想象','长度保持 3 格不变')],
    solution:['原边：O 向右 3 格',ang===180?'旋转 180° → O 向左 3 格':(dir==='cw'?'顺时针':'逆时针')+' 90° → 新的方向','对应点 ('+out[0]+', '+out[1]+')']};
},
/* ---------------- 字母 / 方程 ---------------- */
g_letter(t){
  if(t===1){
    const a=R.i(3,9),k=R.i(3,8);
    return {stem:'每本笔记本 '+a+' 元，买 '+k+' 本需要多少元？如果用字母 n 表示本数，总价怎样表示？',
      fig:Fig.segDiagram({rows:[{label:'1 本',parts:1,value:a+' 元'},{label:'n 本',parts:3,value:a+'n',seg:a+'n'}],total:'总价 = 单价 × 数量'}),
      steps:[K('总价用式子表示为',[''+a+'n','n'+a,a+'+n','n/'+a],a+'n','格式书写','数字写在字母前面，乘号省略'),
        N('当 n = '+k+' 时，总价是多少元？',a*k,'计算失误','把 n 换成 '+k+' 再算')],
      solution:['总价 = '+a+' × n = '+a+'n（元）','n='+k+' 时，'+a+'×'+k+'='+a*k+' 元']};
  }
  if(t===2){
    const a=R.i(3,9);
    return {stem:'当 a = '+a+' 时，比较 a² 与 2a 的大小，并求值。',
      steps:[N('a² = a × a = ?',a*a,'概念·计数单位','a² 表示两个 a 相乘'),N('2a = a + a = ?',2*a,'概念·计数单位','2a 表示两个 a 相加'),
        K('此时 a² 与 2a 的关系是',a*a>2*a?['a² > 2a','a² < 2a','a² = 2a','无法确定']:['a² = 2a','a² > 2a','a² < 2a','无法确定'],a*a>2*a?'a² > 2a':'a² = 2a','概念·计数单位','代入求值后比较')],
      solution:['a²='+a+'×'+a+'='+a*a,'2a=2×'+a+'='+2*a,a*a>2*a?'所以 a² > 2a':'此时恰好相等（a=2）']};
  }
  const v=R.i(40,70),h=R.i(2,5);
  return {stem:'一辆汽车每小时行 v km，行了 '+h+' 小时后离终点还有 30 km。用式子表示全程，并求 v = '+v+' 时的全程。',
    fig:Fig.segDiagram({rows:[{label:'已行',parts:3,value:h+'v',seg:h+'v'},{label:'剩下',parts:1,value:'30'}],total:'全程 = '+h+'v + 30'}),
    steps:[K('全程的式子是',[h+'v + 30',h+'v − 30','v + '+h+' + 30',h+'(v+30)'],h+'v + 30','审题漏条件','已行的路程 + 剩下的路程'),
      N('v = '+v+' 时，已行多少 km？',v*h,'计算失误','路程 = 速度 × 时间'),N('全程是多少 km？',v*h+30,'审题漏条件','别漏掉剩下的 30 km',' km')],
    solution:['已行 = '+h+'v','全程 = '+h+'v+30','代入 v='+v+'：'+h+'×'+v+'+30 = '+(v*h+30)+' km']};
},
g_eq(t){
  let stem,steps,sol,eq,x;
  if(t===1){
    x=R.i(3,19);
    if(R.p([0,1])){const a=R.i(3,15);eq='x + '+a+' = '+(x+a);
      steps=[K('第一步：两边同时',['减去 '+a,'加上 '+a,'乘 '+a,'除以 '+a],'减去 '+a,'法则记错','把左边的常数消掉'),N('x = ?',x,'计算失误','')];
      sol=['两边同时 −'+a,'x = '+(x+a)+'−'+a+' = '+x,'检验：'+x+'+'+a+'='+(x+a)+' ✔'];
    } else {const a=R.i(2,9);eq=a+'x = '+(a*x);
      steps=[K('第一步：两边同时',['除以 '+a,'减去 '+a,'乘 '+a,'加上 '+a],'除以 '+a,'法则记错','系数化为 1'),N('x = ?',x,'计算失误','')];
      sol=['两边同时 ÷'+a,'x = '+a*x+'÷'+a+' = '+x,'检验：'+a+'×'+x+'='+a*x+' ✔'];
    }
    stem='解方程：<span class="hl">'+eq+'</span>';
    return {stem,steps,solution:sol,fig:Fig.balance({left:eq.split('=')[0].trim(),right:eq.split('=')[1].trim()})};
  }
  if(t===2){
    x=R.i(3,15); const a=R.i(2,7), b=R.i(3,20), plus=R.p([true,false]);
    const c=plus?a*x+b:a*x-b; eq=a+'x '+(plus?'+':'−')+' '+b+' = '+c;
    steps=[K('第一步：两边同时 '+(plus?'减':'加')+' '+b+'，得到',[a+'x = '+(plus?c-b:c+b),a+'x = '+c,'x = '+x,a+'x = '+(plus?c+b:c-b)],a+'x = '+(plus?c-b:c+b),'运算顺序','先消常数项，再除系数'),
      N('x = ?',x,'计算失误','两边同时除以 '+a),N('检验：把 x 代回，左边 = ?',c,'格式书写','左边应等于右边 '+c)];
    sol=['两边同时'+(plus?'−':'+')+b+'：'+a+'x = '+(plus?c-b:c+b),'两边同时 ÷'+a+'：x = '+x,'检验：'+a+'×'+x+(plus?'+':'−')+b+' = '+c+' ✔'];
  } else {
    x=R.i(3,12); const a=R.i(2,6), b=R.i(2,9), kind=R.p(['paren','combine']);
    if(kind==='paren'){ eq=a+'(x + '+b+') = '+a*(x+b);
      steps=[K('可以先把两边同时除以 '+a+'，得到',['x + '+b+' = '+(x+b),'x = '+x,'x + '+b+' = '+a*(x+b),'x − '+b+' = '+(x+b)],'x + '+b+' = '+(x+b),'运算顺序','把括号看成一个整体'),
        N('x = ?',x,'计算失误',''),N('检验：左边 = ?',a*(x+b),'格式书写','')];
      sol=['两边 ÷'+a+'：x+'+b+' = '+(x+b),'两边 −'+b+'：x = '+x,'检验：'+a+'×('+x+'+'+b+') = '+a*(x+b)+' ✔'];
    } else { const b2=R.i(2,6); eq=a+'x + '+b2+'x = '+((a+b2)*x);
      steps=[N('先合并：'+a+'x + '+b2+'x = 几 x？',a+b2,'概念·计数单位','系数相加，字母不变'),N('x = ?',x,'计算失误',''),N('检验：左边 = ?',(a+b2)*x,'格式书写','')];
      sol=['合并同类项：('+a+'+'+b2+')x = '+(a+b2)+'x','x = '+(a+b2)*x+'÷'+(a+b2)+' = '+x,'检验 ✔'];
    }
  }
  return {stem:'解方程：<span class="hl">'+eq+'</span>',steps,solution:sol,fig:Fig.balance({left:eq.split('=')[0].trim(),right:eq.split('=')[1].trim(),caption:'等式两边同步变化，天平始终平衡'})};
},
g_eqapp(t){
  if(t===1){
    const x=R.i(12,60),k=R.i(2,4),S=x*(k+1);
    return {stem:'一套衣服共 '+S+' 元，上衣的价钱是裤子的 '+k+' 倍。裤子多少元？上衣多少元？',
      fig:Fig.segDiagram({rows:[{label:'裤子',parts:1,value:'x'},{label:'上衣',parts:k,value:k+'x',seg:'x'}],total:'共 '+S+' 元'}),
      steps:[K('设谁为 x 更合适？',['裤子的价钱','上衣的价钱','总价','倍数'],'裤子的价钱','审题漏条件','设“1 倍量”为 x'),
        K('等量关系式是',['x + '+k+'x = '+S,k+'x − x = '+S,'x × '+k+' = '+S,'x + '+S+' = '+k+'x'],'x + '+k+'x = '+S,'审题漏条件','上衣 + 裤子 = 总价'),
        N('裤子 x = ?',x,'计算失误',(k+1)+'x = '+S),N('上衣 = ?',k*x,'审题漏条件','别漏求上衣',' 元')],
      solution:['设裤子 x 元，上衣 '+k+'x 元','x+'+k+'x='+S+' → '+(k+1)+'x='+S,'x = '+x+'，上衣 = '+k+'×'+x+' = '+k*x,'检验：'+x+'+'+k*x+' = '+S+' ✔']};
  }
  if(t===2){
    const x=R.i(8,30),k=R.i(2,4),d=R.i(5,20),S=k*x-x+d*0;
    const diff=(k-1)*x;
    return {stem:'果园里桃树的棵数是梨树的 '+k+' 倍，桃树比梨树多 '+diff+' 棵。梨树有多少棵？桃树有多少棵？',
      fig:Fig.segDiagram({rows:[{label:'梨树',parts:1,value:'x'},{label:'桃树',parts:k,value:k+'x',seg:'x'}],total:'桃树 − 梨树 = '+diff+' 棵'}),
      steps:[K('等量关系式是',[k+'x − x = '+diff,k+'x + x = '+diff,'x − '+k+'x = '+diff,k+'x = '+diff],k+'x − x = '+diff,'审题漏条件','“比…多”用减法'),
        N('梨树 x = ?',x,'计算失误',(k-1)+'x = '+diff),N('桃树 = ?',k*x,'审题漏条件','',' 棵')],
      solution:['设梨树 x 棵，桃树 '+k+'x 棵',k+'x−x='+diff+' → '+(k-1)+'x='+diff,'x = '+x+'，桃树 '+k*x+' 棵']};
  }
  const v1=R.i(45,70),v2=R.i(35,60),h=R.i(2,4),S=(v1+v2)*h;
  return {stem:'甲乙两地相距 '+S+' km，两车同时从两地相对开出，甲车每小时 '+v1+' km，经过 '+h+' 小时相遇。乙车每小时行多少千米？',
    fig:Fig.segDiagram({rows:[{label:'甲车',parts:3,value:v1*h+' km',seg:v1+'×'+h},{label:'乙车',parts:2,value:h+'x',seg:'x×'+h}],total:'全程 '+S+' km'}),
    steps:[K('等量关系式是',['(甲速 + 乙速) × 相遇时间 = 全程','甲速 × 乙速 = 全程','甲速 − 乙速 = 全程','全程 ÷ 甲速 = 乙速'],'(甲速 + 乙速) × 相遇时间 = 全程','审题漏条件','相遇问题：路程和 = 全程'),
      N('两车 '+h+' 小时共行多少 km？',S,'计算失误','就是全程'),N('乙车速度 x = ?',v2,'计算失误','('+v1+'+x)×'+h+' = '+S,' km/时')],
    solution:['设乙车每小时 x km','('+v1+'+x)×'+h+' = '+S,v1+'+x = '+S+'÷'+h+' = '+(v1+v2),'x = '+v2+' km/时']};
},
/* ---------------- 多边形面积 ---------------- */
g_areapar(t){
  if(t===1){
    const b=R.i(4,14),h=R.i(3,12);
    return {stem:'求下面平行四边形的面积（单位：cm）。',fig:Fig.parallelogram({b,h,slant:R.i(1,3)}),
      steps:[K('计算面积应该用',['底 × 高','底 × 斜边','(底+高)×2','底 × 高 ÷ 2'],'底 × 高','公式用错','高必须垂直于底'),
        N('面积 = ?',b*h,'公式用错','',' cm²')],
      solution:['S = a × h','= '+b+' × '+h,'= '+b*h+' cm²']};
  }
  if(t===2){
    const b=R.i(4,12),h=R.i(3,11),S=b*h, ask=R.p(['h','b']);
    return {stem:'一个平行四边形的面积是 '+S+' cm²，'+(ask==='h'?'底是 '+b+' cm，求高。':'高是 '+h+' cm，求底。'),
      fig:Fig.parallelogram({b,h,slant:2,area:true}),
      steps:[K('求'+(ask==='h'?'高':'底')+'的方法',['面积 ÷ '+(ask==='h'?'底':'高'),'面积 × '+(ask==='h'?'底':'高'),'面积 ÷ 2','面积 × 2'],'面积 ÷ '+(ask==='h'?'底':'高'),'公式用错','由 S=ah 反推'),
        N((ask==='h'?'高':'底')+' = ?',ask==='h'?h:b,'计算失误','',' cm')],
      solution:['S = a×h → '+(ask==='h'?'h = S÷a':'a = S÷h'),'= '+S+' ÷ '+(ask==='h'?b:h),'= '+(ask==='h'?h:b)+' cm']};
  }
  const b=R.i(2,6),hdm=R.i(3,9),h=rd(hdm/10,2),S=rd(b*h,4);
  return {stem:'一块平行四边形菜地，底 '+b+' m，高 '+hdm+' dm。这块地的面积是多少平方米？如果每平方米收菜 4 kg，一共收菜多少千克？',
    fig:Fig.parallelogram({b,h:h*3,slant:1,unit:'m'}),
    steps:[N('先把高换算成米：'+hdm+' dm = ? m',h,'单位与进率','1 m = 10 dm，小单位化大单位除以 10'),
      N('面积 = ? m²',S,'单位与进率','单位统一后再乘'),N('一共收菜多少 kg？',rd(S*4,4),'审题漏条件','每平方米 4 kg',' kg')],
    solution:[hdm+' dm = '+h+' m','S = '+b+'×'+h+' = '+S+' m²','收菜 '+S+'×4 = '+rd(S*4,4)+' kg']};
},
g_areatri(t){
  if(t===1){
    const b=R.i(4,16),h=R.i(3,12),ap=R.i(1,Math.max(1,b-1));
    return {stem:'求下面三角形的面积（单位：cm）。',fig:Fig.triangle({b,h,apex:ap}),
      steps:[N('底 × 高 = ?',b*h,'公式用错','先算出等底等高平行四边形的面积'),
        N('三角形面积 = ?',b*h/2,'公式用错','别忘了 ÷2',' cm²')],
      solution:['S = a×h÷2','= '+b+'×'+h+'÷2','= '+b*h/2+' cm²']};
  }
  if(t===2){
    const b=R.i(4,14),h=R.i(3,10),S=b*h/2,ask=R.p(['h','b']);
    return {stem:'一个三角形的面积是 '+S+' cm²，'+(ask==='h'?'底 '+b+' cm，求这条底上的高。':'高 '+h+' cm，求对应的底。'),
      fig:Fig.triangle({b,h,apex:Math.round(b/3)}),
      steps:[K('反求'+(ask==='h'?'高':'底')+'要先',['面积 × 2 再除以'+(ask==='h'?'底':'高'),'面积直接除以'+(ask==='h'?'底':'高'),'面积 ÷ 2','面积 × '+(ask==='h'?'底':'高')],'面积 × 2 再除以'+(ask==='h'?'底':'高'),'公式用错','h = 2S ÷ a'),
        N('2S = ?',2*S,'公式用错',''),N((ask==='h'?'高':'底')+' = ?',ask==='h'?h:b,'计算失误','',' cm')],
      solution:['S = ah÷2 → '+(ask==='h'?'h = 2S÷a':'a = 2S÷h'),'2S = '+2*S,'÷'+(ask==='h'?b:h)+' = '+(ask==='h'?h:b)+' cm']};
  }
  const b=R.i(6,14),h=R.i(4,10),S=b*h/2, ratio=R.p([2,3]);
  return {stem:'一个三角形与一个平行四边形等底等高。三角形面积是 '+S+' cm²。平行四边形的面积是多少？如果平行四边形的底是 '+b+' cm，它的高是多少？',
    fig:Fig.triangle({b,h,apex:Math.round(b/3)}),figAfter:Fig.triangle({b,h,apex:Math.round(b/3),double:true}),
    steps:[K('等底等高时，平行四边形面积是三角形的',['2 倍','一半','相等','4 倍'],'2 倍','概念·计数单位','两个完全一样的三角形拼成平行四边形'),
      N('平行四边形面积 = ?',2*S,'公式用错','',' cm²'),N('它的高 = ?',h,'计算失误','用 S÷底',' cm')],
      solution:['等底等高：S▱ = 2 × S△','S▱ = 2×'+S+' = '+2*S+' cm²','h = '+2*S+'÷'+b+' = '+h+' cm']};
},
g_areatrap(t){
  const a=R.i(3,9),b=a+R.i(2,8),h=R.i(3,10);
  if(t===1) return {stem:'求下面梯形的面积（单位：cm）。',fig:Fig.trapezoid({a,b,h}),
    steps:[N('上底 + 下底 = ?',a+b,'公式用错',''),N('(上底+下底) × 高 = ?',(a+b)*h,'公式用错',''),N('梯形面积 = ?',(a+b)*h/2,'公式用错','别忘了 ÷2',' cm²')],
    solution:['S = (a+b)×h÷2','= ('+a+'+'+b+')×'+h+'÷2','= '+(a+b)*h/2+' cm²']};
  if(t===2){ const S=(a+b)*h/2;
    return {stem:'一个梯形的面积是 '+S+' cm²，上底 '+a+' cm，下底 '+b+' cm，求高。',fig:Fig.trapezoid({a,b,h,area:true}),
      steps:[N('上底 + 下底 = ?',a+b,'公式用错',''),N('2S = ?',2*S,'公式用错','h = 2S ÷ (a+b)'),N('高 = ?',h,'计算失误','',' cm')],
      solution:['h = 2S÷(a+b)','= '+2*S+' ÷ '+a+b,'= '+h+' cm']};
  }
  const top=R.i(3,6),bot=top+R.i(4,8),layers=bot-top+1;
  const total=(top+bot)*layers/2;
  return {stem:'一堆钢管堆成梯形：最上层 '+top+' 根，最下层 '+bot+' 根，每相邻两层相差 1 根。这堆钢管一共有多少根？',
    fig:Fig.trapezoid({a:top,b:bot,h:layers,unit:'层'}),
    steps:[N('一共有多少层？',layers,'审题漏条件','层数 = 下层根数 − 上层根数 + 1'),
      K('可以用哪个模型计算？',['梯形面积模型 (上底+下底)×层数÷2','长方形面积模型','三角形面积模型','周长模型'],'梯形面积模型 (上底+下底)×层数÷2','审题漏条件','每层根数依次递增，正好是梯形'),
      N('一共多少根？',total,'计算失误','',' 根')],
    solution:['层数 = '+bot+'−'+top+'+1 = '+layers,'总根数 = ('+top+'+'+bot+')×'+layers+'÷2','= '+total+' 根']};
},
g_areacomp(t){
  if(t===1){
    const w=R.i(6,12),h=R.i(4,8),th=R.i(2,5);
    return {stem:'下面是房子侧面墙的形状（单位：m），求它的面积。',fig:Fig.composite({kind:'house',w,h,th}),
      steps:[N('长方形部分面积 = ?',w*h,'公式用错','长 × 宽'),N('三角形部分面积 = ?',w*th/2,'公式用错','底 × 高 ÷ 2'),N('总面积 = ?',w*h+w*th/2,'公式用错','两部分相加',' m²')],
      solution:['分割成长方形和三角形','长方形：'+w+'×'+h+' = '+w*h,'三角形：'+w+'×'+th+'÷2 = '+w*th/2,'合计 '+rd(w*h+w*th/2,4)+' m²']};
  }
  if(t===2){
    const w=R.i(8,14),h=R.i(6,10),cw=R.i(2,4),ch=R.i(2,4);
    return {stem:'从大长方形的右上角剪去一个小长方形（单位：m），求剩下部分的面积。',fig:Fig.composite({kind:'L',w,h,cw,ch}),
      steps:[N('大长方形面积 = ?',w*h,'公式用错',''),N('剪去的小长方形面积 = ?',cw*ch,'审题漏条件','看清缺口尺寸'),N('剩下面积 = ?',w*h-cw*ch,'公式用错','大 − 小',' m²')],
      solution:['添补法：先补成完整长方形','大：'+w+'×'+h+' = '+w*h,'小：'+cw+'×'+ch+' = '+cw*ch,'剩下 '+w*h+'−'+cw*ch+' = '+(w*h-cw*ch)+' m²']};
  }
  const a=R.i(8,14),b=R.i(4,7),h=R.i(4,8),tw=R.i(2,4),th=R.i(2,3);
  const S=rd((b+h)*a/2 - tw*th,4);
  return {stem:'一块梯形广告牌（上底 '+h+' m、下底 '+b+' m、高 '+a+' m），中间挖去一个长 '+tw+' m、宽 '+th+' m 的长方形窗口。求需要油漆的面积。',
    fig:Fig.composite({kind:'trap',a,b,h}),
    steps:[N('梯形面积 = ?',(b+h)*a/2,'公式用错','(上底+下底)×高÷2'),N('窗口面积 = ?',tw*th,'审题漏条件',''),N('油漆面积 = ?',S,'公式用错','梯形 − 窗口',' m²')],
    solution:['梯形 S = ('+h+'+'+b+')×'+a+'÷2 = '+(b+h)*a/2,'窗口 S = '+tw+'×'+th+' = '+tw*th,'油漆面积 = '+S+' m²']};
},
g_areaunit(t){
  const cases=[['公顷','平方米',10000],['平方千米','公顷',100],['平方米','公顷',1/10000],['平方千米','平方米',1000000],['公顷','平方千米',.01]];
  const c=t===1?cases[R.i(0,1)]:cases[R.i(0,4)];
  const v=t===3?R.i(2,9)/2:R.i(2,20);
  const ans=rd(v*c[2],6);
  const steps=[N('1 '+c[0]+' = 多少 '+c[1]+'？',c[2],'单位与进率','记住进率链条'),
    K('换算方向是',['乘进率','除以进率','加进率','减进率'],c[2]>=1?'乘进率':'除以进率','单位与进率','大单位化小单位用乘'),
    N(v+' '+c[0]+' = ? '+c[1],ans,'单位与进率','')];
  const sol=['1 '+c[0]+' = '+c[2]+' '+c[1],v+' '+(c[2]>=1?'×':'÷')+' '+(c[2]>=1?c[2]:1/c[2])+' = '+ans+' '+c[1]];
  if(t===3){ const yield_=R.i(6,9); steps.push(N('如果每公顷收小麦 '+yield_+' 吨，'+v+' 公顷共收多少吨？',rd(v*yield_,4),'审题漏条件','',' 吨')); sol.push('产量 = '+v+'×'+yield_+' = '+rd(v*yield_,4)+' 吨'); }
  return {stem:'面积单位换算'+(t===3?'与解决问题':'')+'：把 <span class="hl">'+v+' '+c[0]+'</span> 换算成 '+c[1]+'。',fig:Fig.unitScale({hi:c[0]==='公顷'?3:c[0]==='平方千米'?4:2,hideRates:true}),figAfter:Fig.unitScale({hi:c[0]==='公顷'?3:c[0]==='平方千米'?4:2}),steps,solution:sol};
},
/* ---------------- 可能性 / 植树 / 找次品 ---------------- */
g_prob(t){
  const r=R.i(3,6),y=R.i(1,2),g=R.i(1,2);
  const tot=r+y+g;
  const steps=[N('一共有多少个球？',tot,'计算失误',''),
    K('摸到哪种球的可能性最大？',['红球','黄球','绿球','一样大'],'红球','概念·计数单位','数量越多可能性越大'),
    K('“摸到红球”是',['一定发生','可能发生','不可能发生','无法判断'],'可能发生','概念·计数单位','还有其他颜色，所以只是可能')];
  if(t>=2) steps.push(N('要使摸到红球和绿球的可能性相等，绿球应该有多少个？',r,'概念·计数单位','数量相等可能性相等'));
  if(t===3) steps.push(K('任意摸一个，摸到的球的颜色有几种可能？',['3 种','2 种','1 种',tot+' 种'],'3 种','概念·计数单位','按颜色种类数，不是按个数'));
  return {stem:'袋子里有 '+r+' 个红球、'+y+' 个黄球、'+g+' 个绿球，除颜色外完全相同，任意摸一个。',
    fig:Fig.spinner({sectors:[{n:r,c:'#ff4d5e',t:'红'+r},{n:y,c:'#ffb020',t:'黄'+y},{n:g,c:'#12b981',t:'绿'+g}]}),
    steps,solution:['总数 '+tot+' 个','红球最多 → 摸到红球可能性最大','可能性大小由数量多少决定，不是“一定”']};
},
g_trees(t){
  if(t===1){
    const gap=R.i(3,8),n=R.i(5,12),L=gap*(n-1);
    return {stem:'一条 '+L+' m 长的小路一边植树，每隔 '+gap+' m 栽一棵，两端都栽。一共要栽多少棵？',
      fig:Fig.trees({n:Math.min(n,7),mode:'both',noRule:true}),figAfter:Fig.trees({n:Math.min(n,7),mode:'both'}),
      steps:[N('间隔数 = ?',n-1,'审题漏条件','总长 ÷ 间隔长'),K('两端都栽时，棵数 =',['间隔数 + 1','间隔数','间隔数 − 1','间隔数 × 2'],'间隔数 + 1','法则记错','两端各多一棵中的一棵'),N('棵数 = ?',n,'计算失误','',' 棵')],
      solution:['间隔数 = '+L+'÷'+gap+' = '+(n-1),'两端都栽：棵数 = 间隔数+1','= '+n+' 棵']};
  }
  if(t===2){
    const floors=R.i(4,9),sec=R.i(10,25),start=1;
    const total=(floors-start)*sec;
    return {stem:'小明从 1 楼走到 '+floors+' 楼，每上一层楼要用 '+sec+' 秒。照这样计算，一共需要多少秒？',
      fig:Fig.trees({n:Math.min(floors,6),mode:'none',gapLabel:'一层'}),
      steps:[N('从 1 楼到 '+floors+' 楼，实际上几层楼梯？',floors-1,'审题漏条件','楼层数 − 1'),N('一共需要多少秒？',total,'计算失误','',' 秒'),
        K('这属于哪种植树模型？',['两端都不栽（棵数=间隔数−1）类型','两端都栽','只栽一端','封闭图形'],'两端都不栽（棵数=间隔数−1）类型','审题漏条件','楼梯的“段数”比楼层数少 1')],
      solution:['楼梯段数 = '+floors+'−1 = '+(floors-1),'时间 = '+(floors-1)+'×'+sec+' = '+total+' 秒']};
  }
  const gap=R.i(2,5),n=R.i(8,16),L=gap*n;
  return {stem:'一个圆形花坛周长 '+L+' m，沿一圈每隔 '+gap+' m 摆一盆花。一共要摆多少盆？如果改成在一条 '+L+' m 长的直路一边摆（两端都摆），又要多少盆？',
    fig:Fig.trees({n:Math.min(n,8),mode:'one'}),
    steps:[N('圆形（封闭）一圈要摆多少盆？',n,'法则记错','封闭图形：盆数 = 间隔数'),N('直路两端都摆要多少盆？',n+1,'法则记错','比封闭多 1'),K('封闭图形相当于',['只栽一端','两端都栽','两端都不栽','无法确定'],'只栽一端','法则记错','首尾重合')],
    solution:['间隔数 = '+L+'÷'+gap+' = '+n,'封闭：'+n+' 盆','两端都摆：'+(n+1)+' 盆']};
},
g_findfake(t){
  const n=t===1?R.i(4,9):t===2?R.i(10,27):R.i(28,81);
  const times=n<=3?1:n<=9?2:n<=27?3:4;
  const third=Math.ceil(n/3);
  return {stem:'有 '+n+' 个零件，其中 1 个是次品（轻一些）。用天平称，至少称几次能<b>保证</b>找出次品？',
    fig:Fig.balance({left:'? 个',right:'? 个',tilt:-6,caption:'天平一次称量，可以比较出几种情况？'}),
    figAfter:Fig.balance({left:third+' 个',right:third+' 个',tilt:-6,caption:'尽量平均分成 3 份，一次把范围缩到约 1/3'}),
    steps:[K('最优的分法是',['尽量平均分成 3 份','平均分成 2 份','一个一个称','分成 4 份'],'尽量平均分成 3 份','审题漏条件','天平一次能比较出 3 种情况'),
      N('第一次称，每边最多放几个？',third,'审题漏条件','把 '+n+' 尽量平均分成 3 份'),
      N('至少称几次能保证找出？',times,'概念·计数单位','2~3→1 次，4~9→2 次，10~27→3 次，28~81→4 次',' 次')],
    solution:['三分法：'+n+' → '+third+' → '+Math.ceil(third/3)+' → …','规律：3^k 个以内需要 k 次','3^'+(times-1)+' < '+n+' ≤ 3^'+times+' → '+times+' 次']};
},
/* ---------------- 五下：因数倍数 / 质数 ---------------- */
g_factor(t){
  if(t===1){
    const n=R.i(2,20)*R.p([1,1,2]);
    const is2=n%2===0,is5=n%5===0,is3=n%3===0;
    return {stem:'判断 <span class="hl">'+n+'</span> 是不是 2、5、3 的倍数。',fig:Fig.array({rows:Math.min(4,n),cols:Math.min(6,Math.ceil(n/Math.min(4,n)))}),
      steps:[K(n+' 是 2 的倍数吗？',['是','不是'],is2?'是':'不是','法则记错','看个位是不是 0、2、4、6、8'),
        K(n+' 是 5 的倍数吗？',['是','不是'],is5?'是':'不是','法则记错','看个位是不是 0 或 5'),
        N(n+' 各位数字之和 = ?',String(n).split('').reduce((a,b)=>a+Number(b),0),'法则记错',''),
        K(n+' 是 3 的倍数吗？',['是','不是'],is3?'是':'不是','法则记错','数字和是 3 的倍数才是')],
      solution:['个位是 '+n%10,is2?'是 2 的倍数':'不是 2 的倍数',is5?'是 5 的倍数':'不是 5 的倍数','数字和 '+String(n).split('').reduce((a,b)=>a+Number(b),0)+(is3?' 是 3 的倍数':' 不是 3 的倍数')]};
  }
  if(t===2){
    const base=R.p([3,6,9,12,15,18,21,24,27]);
    const n=base*10;
    return {stem:'在 4□0 的方框里填一个数字，使这个三位数同时是 2、3、5 的倍数。',
      steps:[K('同时是 2 和 5 的倍数，个位必须是',['0','5','2','任意'],'0','法则记错','个位是 0'),
        N('4 + □ + 0 必须是 3 的倍数，□ 最小可以填几？',2,'法则记错','4+2+0=6 是 3 的倍数'),
        N('□ 一共有几种填法？',3,'审题漏条件','2、5、8 都可以')],
      solution:['个位 0 → 同时是 2、5 的倍数','4+□ 是 3 的倍数 → □ = 2、5、8','最小填 2，共 3 种填法']};
  }
  const n=R.p([24,36,48,60]);
  const fs=[];for(let i=1;i<=n;i++) if(n%i===0) fs.push(i);
  return {stem:'写出 '+n+' 的所有因数，并回答有关问题。',
    fig:Fig.array({rows:Math.min(6,fs.length/2),cols:Math.min(8,n/Math.min(6,fs.length/2))}),
    steps:[N(n+' 一共有多少个因数？',fs.length,'审题漏条件','一对一对地找，别漏 1 和它本身'),
      N('其中最大的因数是几？',n,'概念·计数单位','一个数最大的因数是它本身'),
      N('其中最小的因数是几？',1,'概念·计数单位',''),
      N(n+' 的因数中，质数有几个？',fs.filter(v=>[2,3,5,7,11,13].indexOf(v)>=0).length,'概念·计数单位','质数只有 1 和它本身两个因数')],
    solution:[n+' 的因数：'+fs.join('、'),'共 '+fs.length+' 个','最大因数是它本身 '+n+'，最小因数是 1']};
},
g_prime(t){
  const primes=[2,3,5,7,11,13,17,19,23,29,31,37], comps=[4,6,8,9,10,12,14,15,16,18,21,25,27];
  if(t===1){
    const isP=R.p([true,false]), n=isP?R.p(primes):R.p(comps);
    return {stem:'判断 <span class="hl">'+n+'</span> 是质数还是合数。',
      steps:[K(n+' 属于',['质数','合数','既不是质数也不是合数','无法判断'],isP?'质数':'合数','概念·计数单位','数一数它有几个因数'),
        N(n+' 的因数一共有几个？',(function(){let c=0;for(let i=1;i<=n;i++)if(n%i===0)c++;return c;})(),'概念·计数单位',''),
        K('最小的质数是',['2','1','3','0'],'2','概念·计数单位','2 是唯一的偶质数')],
      solution:[n+(isP?' 只有 1 和它本身两个因数 → 质数':' 的因数多于 2 个 → 合数'),'1 既不是质数也不是合数','20 以内质数：2、3、5、7、11、13、17、19']};
  }
  if(t===2){
    const n=R.p([24,36,40,60,84,90]);
    const f=[];let m=n,d=2;while(m>1){while(m%d===0){f.push(d);m/=d;}d++;}
    const correct=f.join('×');
    const wrong=[f.slice(0,-1).join('×'),[1].concat(f).join('×'),f.map((v,i)=>i===0?v+1:v).join('×')];
    return {stem:'把 <span class="hl">'+n+'</span> 分解质因数。',
      steps:[K('正确的分解是',[correct].concat(wrong).filter((v,i,a)=>a.indexOf(v)===i).slice(0,4).sort(()=>Math.random()-.5),correct,'概念·计数单位','每个因数都必须是质数，且乘积等于原数'),
        N('分解式中最小的质因数是',f[0],'概念·计数单位',''),N('一共有几个质因数（重复的算多个）？',f.length,'审题漏条件','')],
      solution:[n+' = '+correct,'每个因数都是质数','共 '+f.length+' 个质因数']};
  }
  const p=R.p([[3,5],[5,7],[11,13],[2,3],[7,11]]);
  return {stem:'两个质数的和是 '+(p[0]+p[1])+'，它们的积是多少？（先找出这两个质数）',
    steps:[N('较小的质数是',p[0],'概念·计数单位','从最小的质数开始试'),N('较大的质数是',p[1],'概念·计数单位',''),N('它们的积是',p[0]*p[1],'计算失误','')],
    solution:['和为 '+(p[0]+p[1])+' 的两个质数是 '+p[0]+' 和 '+p[1],'积 = '+p[0]+'×'+p[1]+' = '+p[0]*p[1]]};
},
/* ---------------- 长方体 / 体积 ---------------- */
g_cuboid(t){
  const l=R.i(4,10),w=R.i(3,8),h=R.i(3,9);
  if(t===1){
    const S=2*(l*w+l*h+w*h);
    return {stem:'一个长方体长 '+l+' cm、宽 '+w+' cm、高 '+h+' cm，求它的表面积。',fig:Fig.cuboid({l,w,h}),
      steps:[N('上下两个面的面积和 = ?',2*l*w,'公式用错','长×宽×2'),N('前后两个面的面积和 = ?',2*l*h,'公式用错','长×高×2'),
        N('左右两个面的面积和 = ?',2*w*h,'公式用错','宽×高×2'),N('表面积 = ?',S,'公式用错','三组相加',' cm²')],
      solution:['S = (ab+ah+bh)×2','= ('+l*w+'+'+l*h+'+'+w*h+')×2','= '+S+' cm²']};
  }
  if(t===2){
    const S=l*w+2*l*h+2*w*h;
    return {stem:'做一个无盖的长方体玻璃鱼缸，长 '+l+' dm、宽 '+w+' dm、高 '+h+' dm。至少需要多少平方分米玻璃？',fig:Fig.cuboid({l,w,h,unit:'dm'}),
      steps:[K('无盖鱼缸要算几个面？',['5 个（少上面）','6 个','4 个','3 个'],'5 个（少上面）','审题漏条件','无盖 → 少一个上面'),
        N('底面积 = ?',l*w,'公式用错',''),N('需要玻璃 = ?',S,'审题漏条件','底 + 前后 + 左右',' dm²')],
      solution:['无盖：S = ab + 2ah + 2bh','= '+l*w+' + '+2*l*h+' + '+2*w*h,'= '+S+' dm²']};
  }
  const a=R.i(3,8), n=R.i(2,3);
  const S0=6*a*a, total=n*S0-2*(n-1)*a*a;
  return {stem:'把 '+n+' 个棱长 '+a+' cm 的正方体拼成一个长方体（一字排开），拼成后的表面积比原来 '+n+' 个正方体表面积之和减少了多少平方厘米？拼成后的表面积是多少？',
    fig:Fig.cuboid({l:a*n,w:a,h:a}),
    steps:[N('一个正方体的表面积 = ?',S0,'公式用错','6a²'),N('拼接处有几个？',n-1,'空间想象','n 个排成一排有 n−1 个接口'),
      N('每个接口减少几个面的面积？',2,'空间想象','两个正方体各遮住一个面'),
      N('表面积减少了多少？',2*(n-1)*a*a,'空间想象','',' cm²'),N('拼成后的表面积 = ?',total,'计算失误','',' cm²')],
    solution:['一个正方体 S = 6×'+a+'² = '+S0,'接口 '+(n-1)+' 个，每个少 2 个面','减少 2×'+(n-1)+'×'+a*a+' = '+2*(n-1)*a*a+' cm²','拼后 S = '+n+'×'+S0+' − '+2*(n-1)*a*a+' = '+total+' cm²']};
},
g_volume(t){
  const l=R.i(4,10),w=R.i(3,8),h=R.i(3,9);
  if(t===1){
    return {stem:'一个长方体长 '+l+' cm、宽 '+w+' cm、高 '+h+' cm，求体积。',fig:Fig.cuboid({l,w,h,cubes:true}),
      steps:[N('一层有多少个 1 cm³ 的小正方体？',l*w,'概念·计数单位','长×宽'),N('有几层？',h,'概念·计数单位','高'),N('体积 = ?',l*w*h,'公式用错','',' cm³')],
      solution:['每层 '+l+'×'+w+' = '+l*w+' 个','共 '+h+' 层','V = '+l*w+'×'+h+' = '+l*w*h+' cm³']};
  }
  if(t===2){
    const dm=R.i(2,9), cm3=dm*1000;
    return {stem:'单位换算与容积：'+dm+' dm³ 等于多少 cm³？合多少升？一个棱长 '+dm+' dm 的正方体容器能装水多少升？',
      fig:Fig.cuboid({l:dm,w:dm,h:dm,unit:'dm',cubes:true}),
      steps:[N('1 dm³ = ? cm³',1000,'单位与进率','相邻体积单位进率是 1000'),N(dm+' dm³ = ? cm³',cm3,'单位与进率',''),
        N(dm+' dm³ = ? L',dm,'单位与进率','1 L = 1 dm³'),N('棱长 '+dm+' dm 的正方体容积 = ? L',dm*dm*dm,'公式用错','V=a³',' L')],
      solution:['1 dm³ = 1000 cm³ = 1 L',dm+' dm³ = '+cm3+' cm³ = '+dm+' L','V = '+dm+'³ = '+dm*dm*dm+' dm³ = '+dm*dm*dm+' L']};
  }
  const a=R.i(6,12),b=R.i(4,8),w0=R.i(3,6),rise=R.i(1,3);
  const V=a*b*rise;
  return {stem:'一个长方体容器，从里面量长 '+a+' cm、宽 '+b+' cm，水深 '+w0+' cm。放入一块石头后（完全浸没），水面上升到 '+(w0+rise)+' cm。这块石头的体积是多少立方厘米？',
    fig:Fig.cuboid({l:a,w:b,h:w0+rise,cubes:true}),figAfter:Fig.cuboid({l:a,w:b,h:w0+rise,cubes:true,result:'上升部分体积 = '+a+'×'+b+'×'+rise+' = '+V+' cm³'}),
    steps:[N('水面上升了多少 cm？',rise,'审题漏条件','上升后 − 原来'),K('石头的体积等于',['上升的那部分水的体积','上升后水的总体积','容器的容积','原来水的体积'],'上升的那部分水的体积','概念·计数单位','排水法'),
      N('石头体积 = ?',V,'公式用错','长×宽×上升高度',' cm³')],
    solution:['上升高度 = '+(w0+rise)+'−'+w0+' = '+rise+' cm','V石 = '+a+'×'+b+'×'+rise,'= '+V+' cm³']};
},
/* ---------------- 分数 ---------------- */
g_fracmeaning(t){
  if(t===1){
    const d=R.i(3,9),n=R.i(1,d-1);
    return {stem:'看图回答关于 <span class="hl">'+n+'/'+d+'</span> 的问题。',fig:Fig.fracBar({parts:d,shaded:n}),
      steps:[N('这个分数的分数单位是几分之一？（填分母）',d,'概念·计数单位','分母是几，分数单位就是几分之一'),
        N('它含有几个这样的分数单位？',n,'概念·计数单位','分子表示个数'),
        N('再增加几个这样的单位就等于 1？',d-n,'概念·计数单位','1 = '+d+'/'+d)],
      solution:['分数单位是 1/'+d,n+'/'+d+' 表示 '+n+' 个 1/'+d,'1 − '+n+'/'+d+' = '+(d-n)+'/'+d+'，还差 '+(d-n)+' 个']};
  }
  if(t===2){
    const d=R.i(3,8),n=R.i(1,d-1),k=R.i(2,5);
    return {stem:'根据分数的基本性质填空：<span class="hl">'+n+'/'+d+' = '+(n*k)+'/□</span>',fig:Fig.fracBar({parts:d,shaded:n}),figAfter:Fig.fracBar({parts:d,shaded:n,parts2:d*k,shaded2:n*k,label:n+'/'+d,label2:(n*k)+'/'+(d*k)+'（大小不变）'}),
      steps:[N('分子从 '+n+' 变成 '+n*k+'，是乘了几？',k,'法则记错',''),
        N('分母应该变成多少？',d*k,'法则记错','分子分母同时乘相同的数'),
        K('分数的大小',['不变','变大','变小','无法确定'],'不变','概念·计数单位','这是分数的基本性质')],
      solution:['分子 '+n+'×'+k+' = '+n*k,'分母也要 ×'+k+' → '+d*k,'大小不变：'+n+'/'+d+' = '+(n*k)+'/'+(d*k)]};
  }
  const total=R.i(3,6)*4, part=R.p([2,4]);
  return {stem:'把 '+total+' 个苹果平均分给 4 个小朋友。每人分得这些苹果的几分之几？每人分得多少个？3 人分得这些苹果的几分之几？',
    fig:Fig.fracCircle({parts:4,shaded:1,label:'每人 1/4'}),
    steps:[F('每人分得这些苹果的几分之几？',1,4,'概念·计数单位','把“这些苹果”看作单位 1'),
      N('每人分得多少个？',total/4,'概念·计数单位','总数 ÷ 4',' 个'),
      F('3 人分得这些苹果的几分之几？',3,4,'概念·计数单位','3 个 1/4')],
    solution:['单位“1”是 '+total+' 个苹果','每人 1/4，即 '+total+'÷4 = '+total/4+' 个','3 人是 3/4，共 '+total/4*3+' 个']};
},
g_fracdiv(t){
  if(t===1){
    const a=R.i(2,9),b=R.i(2,9);
    return {stem:'用分数表示 <span class="hl">'+a+' ÷ '+b+'</span> 的结果，并判断它是真分数还是假分数。',
      fig:Fig.fracBar({parts:b,shaded:Math.min(a,b),label:a+'/'+b}),
      steps:[F(a+' ÷ '+b+' = ?（写成分数）',a,b,'法则记错','被除数作分子，除数作分母'),
        K('它是',['真分数','假分数','带分数','整数'],a<b?'真分数':'假分数','概念·计数单位','分子小于分母是真分数')],
      solution:[a+'÷'+b+' = '+a+'/'+b,a<b?'分子 < 分母 → 真分数（小于 1）':'分子 ≥ 分母 → 假分数（大于或等于 1）']};
  }
  if(t===2){
    const d=R.i(3,8),q=R.i(1,3),r=R.i(1,d-1),n=q*d+r;
    return {stem:'把假分数 <span class="hl">'+n+'/'+d+'</span> 化成带分数。',
      fig:Fig.numberLine({from:0,to:q+1,step:1/d,major:1,marks:[{v:n/d,t:n+'/'+d}],fmt:v=>rd(v,2)}),
      steps:[N('分子 ÷ 分母，商是几？',q,'法则记错','商就是整数部分'),N('余数是几？',r,'法则记错','余数作分子'),
        F('分数部分的分子是几？（用最简分数表示分数部分）',r,d,'约分通分','分母不变，能约分要约分')],
      solution:[n+' ÷ '+d+' = '+q+' 余 '+r,'带分数 = '+q+' 又 '+fstr(r,d),'整数部分是商，分子是余数，分母不变']};
  }
  const v=R.p([.25,.4,.75,.6,.125,.875,.2,.45]);
  const den=Math.pow(10,String(v).split('.')[1].length), num=Math.round(v*den), s=simp(num,den);
  return {stem:'把小数 <span class="hl">'+v+'</span> 化成最简分数。',
    fig:Fig.numberLine({from:0,to:1,step:.125,major:1,marks:[{v:v,t:String(v)}],fmt:x=>rd(x,2)}),
    steps:[N('先写成分母是 10、100、1000… 的分数，分母是多少？',den,'法则记错','看小数位数'),
      N('此时分子是多少？',num,'法则记错',''),
      F('约成最简分数是',s[0],s[1],'约分通分','分子分母同时除以最大公因数 '+gcd(num,den))],
    solution:[v+' = '+num+'/'+den,'最大公因数是 '+gcd(num,den),'约分得 '+s[0]+'/'+s[1]]};
},
g_gcflcm(t){
  const pairs=[[12,18],[8,12],[16,24],[9,12],[10,15],[6,8],[15,20],[14,21]];
  const p=R.p(pairs), g=gcd(p[0],p[1]), L=lcm(p[0],p[1]);
  if(t===1) return {stem:'求 <span class="hl">'+p[0]+' 和 '+p[1]+'</span> 的最大公因数。',
    fig:Fig.venn({la:p[0]+'的因数',lb:p[1]+'的因数',left:[],mid:['?'],right:[],caption:'中间重叠部分是它们的公因数'}),
    figAfter:Fig.venn({la:p[0]+'的因数',lb:p[1]+'的因数',left:[],mid:[String(g)],right:[],caption:'最大公因数 = '+g}),
    steps:[N(p[0]+' 和 '+p[1]+' 的最大公因数 = ?',g,'概念·计数单位','可以用列举法或短除法'),
      N('把 '+p[0]+'/'+p[1]+' 约成最简分数，分子是几？',p[0]/g,'约分通分','分子分母同时除以最大公因数'),
      F('最简分数是',p[0]/g,p[1]/g,'约分通分','')],
    solution:['最大公因数 = '+g,p[0]+'÷'+g+' = '+p[0]/g+'，'+p[1]+'÷'+g+' = '+p[1]/g,'约分结果 '+fstr(p[0],p[1])==='1'?p[0]/g+'/'+p[1]/g:fstr(p[0],p[1])]};
  if(t===2) return {stem:'求 <span class="hl">'+p[0]+' 和 '+p[1]+'</span> 的最小公倍数，并用它作公分母通分。',
    steps:[N('最小公倍数 = ?',L,'概念·计数单位','两数之积 ÷ 最大公因数'),
      N('把 1/'+p[0]+' 通分，分子变成几？',L/p[0],'约分通分','分母乘几，分子也乘几'),
      N('把 1/'+p[1]+' 通分，分子变成几？',L/p[1],'约分通分','')],
    solution:['最小公倍数 = '+p[0]+'×'+p[1]+'÷'+g+' = '+L,'1/'+p[0]+' = '+(L/p[0])+'/'+L,'1/'+p[1]+' = '+(L/p[1])+'/'+L]};
  const a=R.p([2,3,4,5,6]),b=R.p([3,4,6,8]),L2=lcm(a,b);
  return {stem:'一路车每 '+a+' 分钟发一辆，二路车每 '+b+' 分钟发一辆。早上 7:00 两路车同时发车，至少再过多少分钟又同时发车？这时是几时几分？',
    steps:[K('这个问题是求',['最小公倍数','最大公因数','两数之和','两数之积'],'最小公倍数','审题漏条件','“再次同时”→ 最小公倍数'),
      N('至少再过多少分钟？',L2,'概念·计数单位','',' 分钟'),
      N('这时是 7 时几分？（只填分钟数）',L2>=60?L2-60:L2,'审题漏条件','注意超过 60 分要进 1 小时')],
    solution:['求 '+a+' 和 '+b+' 的最小公倍数 = '+L2,'再过 '+L2+' 分钟','时刻 = 7:00 + '+L2+' 分 = '+(L2>=60?'8':'7')+':'+String(L2>=60?L2-60:L2).padStart(2,'0')]};
},
g_fracadd(t){
  let n1,d1,n2,d2,op,steps,sol,fig;
  if(t===1){
    d1=R.i(4,10);n1=R.i(1,d1-2);n2=R.i(1,d1-n1);d2=d1;op='+';
  } else { const ds=R.p([[2,3],[3,4],[4,6],[2,5],[6,8],[3,5],[4,10]]);d1=ds[0];d2=ds[1];n1=R.i(1,d1-1);n2=R.i(1,d2-1);op=t===3?R.p(['+','−']):'+'; }
  const L=lcm(d1,d2), a=n1*(L/d1), b=n2*(L/d2);
  let rn=op==='+'?a+b:a-b, rd_=L;
  if(rn<0){rn=Math.abs(rn);op='−';}
  const s=simp(Math.abs(rn),rd_);
  fig=Fig.fracBar({parts:d1,shaded:n1,parts2:d2,shaded2:n2,label:n1+'/'+d1,label2:n2+'/'+d2});
  const figAfter=Fig.fracBar({parts:Math.min(L,24),shaded:Math.min(Math.round(a/L*Math.min(L,24)),Math.min(L,24)),parts2:Math.min(L,24),shaded2:Math.min(Math.round(b/L*Math.min(L,24)),Math.min(L,24)),parts3:Math.min(L,24),shaded3:Math.min(Math.round(Math.abs(rn)/L*Math.min(L,24)),Math.min(L,24)),label:a+'/'+L,label2:b+'/'+L,label3:'结果 '+fstr(Math.abs(rn),rd_)});
  steps=[N('两个分母的最小公倍数（公分母）= ?',L,'约分通分','先通分才能加减'),
    N(n1+'/'+d1+' 通分后分子是几？',a,'约分通分','分子分母同时乘 '+(L/d1)),
    N(n2+'/'+d2+' 通分后分子是几？',b,'约分通分','分子分母同时乘 '+(L/d2)),
    F('计算结果（最简分数）',Math.abs(rn),rd_,'概念·计数单位','分母不变，分子相'+(op==='+'?'加':'减')+'，最后约分')];
  sol=['公分母 = '+L,n1+'/'+d1+' = '+a+'/'+L+'，'+n2+'/'+d2+' = '+b+'/'+L,a+'/'+L+' '+(op==='+'?'+':'−')+' '+b+'/'+L+' = '+Math.abs(rn)+'/'+L,'约分：'+s[0]+'/'+s[1]];
  return {stem:'计算 <span class="hl">'+n1+'/'+d1+' '+(op==='+'?'+':'−')+' '+n2+'/'+d2+'</span>，把过程补全。',fig,figAfter,steps,solution:sol};
},
/* ---------------- 折线统计图 ---------------- */
g_linestat(t){
  const labels=['1月','2月','3月','4月','5月','6月'];
  const d1=[R.i(3,8),R.i(6,12),R.i(12,18),R.i(18,26),R.i(20,28),R.i(14,20)];
  const d2=d1.map(v=>v+R.i(-4,4));
  const fig=Fig.lineChart({series:[{name:'甲市',data:d1},{name:'乙市',data:d2}],labels,title:'气温/℃'});
  const maxI=d1.indexOf(Math.max(...d1));
  let fastI=1,fastV=-1; for(let i=1;i<d1.length;i++){const dd=d1[i]-d1[i-1];if(dd>fastV){fastV=dd;fastI=i;}}
  const steps=[N('甲市气温最高是多少 ℃？',Math.max(...d1),'审题漏条件','看折线的最高点'),
    K('甲市气温上升最快的是哪两个月之间？',uniqOpts(labels[fastI-1]+'到'+labels[fastI],[labels[0]+'到'+labels[1],labels[4]+'到'+labels[5],labels[2]+'到'+labels[3]]),labels[fastI-1]+'到'+labels[fastI],'审题漏条件','线段越陡上升越快')];
  if(t>=2) steps.push(N('甲市 '+labels[maxI]+' 与乙市同月气温相差多少 ℃？',Math.abs(d1[maxI]-d2[maxI]),'审题漏条件','两条折线之间的距离'));
  if(t===3){ const avg=rd(d1.reduce((a,b)=>a+b,0)/6,2);
    steps.push(N('甲市这 6 个月的平均气温是多少 ℃？（保留两位小数）',avg,'计算失误','总数 ÷ 份数'));
    steps.push(K('要清楚看出气温的变化趋势，应选',['折线统计图','条形统计图','统计表','扇形统计图'],'折线统计图','概念·计数单位','折线看变化，条形比多少'));
  }
  return {stem:'看下面的复式折线统计图回答问题。',fig,steps,
    solution:['甲市最高 '+Math.max(...d1)+' ℃（'+labels[maxI]+'）','上升最快：'+labels[fastI-1]+'→'+labels[fastI]+'，上升 '+fastV+' ℃','折线统计图能清楚反映数量的增减变化']};
}
};
if(typeof module!=='undefined'){ module.exports={GENS,R,gcd,lcm,rd,simp,fstr}; }
