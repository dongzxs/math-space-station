/* ============================================================
   figures.js — 纯 SVG 图形引擎（几何 / 分数 / 统计 / 图表）
   所有函数返回 SVG 字符串，离线可用，无外部依赖
   ============================================================ */
const C = {
  ink:'#0d1330', navy:'#1e2a63', blue:'#3b6dff', blueL:'#6f97ff', cyan:'#22d3ee',
  lime:'#a3e635', green:'#12b981', amber:'#ffb020', orange:'#ff7a45',
  magenta:'#f0479c', violet:'#8b5cf6', red:'#ff4d5e', grid:'#c9d5f5',
  fillA:'rgba(59,109,255,.18)', fillB:'rgba(240,71,156,.16)', fillC:'rgba(163,230,53,.28)',
  fillD:'rgba(255,176,32,.22)', paper:'#ffffff'
};
const SERIES = ['#3b6dff','#f0479c','#12b981','#ffb020','#8b5cf6','#22d3ee','#ff7a45','#a3e635'];

function n2(v){ return Math.round(v*100)/100; }
function esc(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
function T(x,y,s,o){
  o=o||{};
  return `<text x="${n2(x)}" y="${n2(y)}" font-size="${o.fs||13}" font-weight="${o.fw||700}" fill="${o.c||C.ink}" text-anchor="${o.a||'middle'}" dominant-baseline="${o.bl||'middle'}" font-family="inherit"${o.rot?` transform="rotate(${o.rot} ${n2(x)} ${n2(y)})"`:''}>${esc(s)}</text>`;
}
function SVG(w,h,inner,cls){
  return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" class="${cls||''}" xmlns="http://www.w3.org/2000/svg" role="img" style="max-width:100%;height:auto">${inner}</svg>`;
}
function gridBg(x,y,w,h,step,color){
  let s=`<defs><pattern id="gp${x}_${y}_${step}" width="${step}" height="${step}" patternUnits="userSpaceOnUse"><path d="M ${step} 0 L 0 0 0 ${step}" fill="none" stroke="${color||C.grid}" stroke-width="1"/></pattern></defs>`;
  s+=`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#gp${x}_${y}_${step})" stroke="${color||C.grid}"/>`;
  return s;
}
function arrowDefs(){
  return `<defs><marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${C.navy}"/></marker>
  <marker id="arR" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${C.magenta}"/></marker></defs>`;
}
function dimH(x1,x2,y,label,color){
  label=String(label); if(color&&typeof color==='object') color=color.color; const c=color||C.navy;
  return `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="${c}" stroke-width="1.4" marker-start="url(#ar)" marker-end="url(#ar)"/>`+
    `<rect x="${(x1+x2)/2-label.length*4.6-4}" y="${y-9}" width="${label.length*9.2+8}" height="18" rx="5" fill="#fff" opacity=".92"/>`+
    T((x1+x2)/2,y,label,{c:c,fs:12.5});
}
function dimV(y1,y2,x,label,color){
  label=String(label); if(color&&typeof color==='object') color=color.color; const c=color||C.navy;
  return `<line x1="${x}" y1="${y1}" x2="${x}" y2="${y2}" stroke="${c}" stroke-width="1.4" marker-start="url(#ar)" marker-end="url(#ar)"/>`+
    `<rect x="${x-label.length*4.6-4}" y="${(y1+y2)/2-9}" width="${label.length*9.2+8}" height="18" rx="5" fill="#fff" opacity=".92"/>`+
    T(x,(y1+y2)/2,label,{c:c,fs:12.5});
}
function rightAngle(x,y,dx,dy,s){
  s=s||9; return `<path d="M ${x+dx*s} ${y} L ${x+dx*s} ${y+dy*s} L ${x} ${y+dy*s}" fill="none" stroke="${C.navy}" stroke-width="1.3"/>`;
}

const Fig = {
  /* ---------- 平行四边形（可剪拼动画） ---------- */
  parallelogram(o){
    o=o||{}; const b=o.b||6,h=o.h||4,slant=o.slant==null?2:o.slant,u=o.unit||'cm';
    const S=o.scale||34, ox=54, oy=30+h*S+34, W=Math.max(300,(b+Math.abs(slant))*S+120), H=oy+30;
    const P=[[ox,oy],[ox+b*S,oy],[ox+b*S+slant*S,oy-h*S],[ox+slant*S,oy-h*S]];
    const pts=P.map(p=>p.join(',')).join(' ');
    let s=arrowDefs();
    if(o.grid) s+=gridBg(20,20,W-40,H-50,S/2,'rgba(59,109,255,.13)');
    s+=`<polygon points="${pts}" fill="${C.fillA}" stroke="${C.blue}" stroke-width="2.4" stroke-linejoin="round"/>`;
    if(o.showHeight!==false){
      const hx=ox+slant*S;
      s+=`<line x1="${hx}" y1="${oy}" x2="${hx}" y2="${oy-h*S}" stroke="${C.magenta}" stroke-width="2" stroke-dasharray="6 4"/>`;
      s+=rightAngle(hx,oy,1,-1);
      const left=slant>=1.5;
      s+=T(hx+(left?-12:16),oy-h*S*(o.area?.62:.5),'高 '+h,{c:C.magenta,fs:12.5,a:left?'end':'start'});
    }
    if(o.cut){
      const tri=`${ox},${oy} ${ox+slant*S},${oy} ${ox+slant*S},${oy-h*S}`;
      s+=`<polygon points="${tri}" fill="${C.fillD}" stroke="${C.amber}" stroke-width="2">`;
      if(o.animate) s+=`<animateTransform attributeName="transform" type="translate" values="0 0; ${b*S} 0; ${b*S} 0; 0 0" keyTimes="0;0.4;0.75;1" dur="4s" repeatCount="indefinite"/>`;
      s+=`</polygon>`;
      s+=`<rect x="${ox}" y="${oy-h*S}" width="${b*S}" height="${h*S}" fill="none" stroke="${C.green}" stroke-width="1.8" stroke-dasharray="7 5"/>`;
      s+=T(ox+b*S/2,oy-h*S-16,'剪拼后 = 长方形（面积不变）',{c:C.green,fs:12.5});
    }
    s+=dimH(ox,ox+b*S,oy+22,'底 '+b+u);
    if(o.area) s+=T(ox+b*S*(o.cut?.62:.5),oy-h*S*.28,'S = '+n2(b*h)+' '+u+'²',{c:C.navy,fs:15});
    return SVG(W,H,s);
  },
  /* ---------- 三角形 ---------- */
  triangle(o){
    o=o||{}; const b=o.b||6,h=o.h||4,ap=o.apex==null?2:o.apex,u=o.unit||'cm';
    const S=o.scale||34, ox=54, oy=30+h*S+34, W=Math.max(300,(b+Math.max(0,ap-b))*S+140), H=oy+34;
    const A=[ox,oy],B=[ox+b*S,oy],Cp=[ox+ap*S,oy-h*S];
    let s=arrowDefs();
    if(o.grid) s+=gridBg(20,20,W-40,H-50,S/2,'rgba(59,109,255,.13)');
    s+=`<polygon points="${A} ${B} ${Cp}" fill="${C.fillB}" stroke="${C.magenta}" stroke-width="2.4" stroke-linejoin="round"/>`;
    if(o.showHeight!==false){
      const fx=ox+ap*S, inside=ap>=0&&ap<=b;
      if(!inside) s+=`<line x1="${ox}" y1="${oy}" x2="${fx}" y2="${oy}" stroke="${C.navy}" stroke-width="1.2" stroke-dasharray="4 4"/>`;
      s+=`<line x1="${fx}" y1="${oy}" x2="${fx}" y2="${oy-h*S}" stroke="${C.blue}" stroke-width="2" stroke-dasharray="6 4"/>`;
      s+=rightAngle(fx,oy,ap<=b/2?1:-1,-1);
      s+=T(fx+(ap<=b/2?16:-16),oy-h*S/2,'高 '+h,{c:C.blue,fs:12.5,a:ap<=b/2?'start':'end'});
    }
    if(o.double){
      s+=`<polygon points="${Cp} ${B} ${ox+(b+ap)*S},${oy-h*S}" fill="${C.fillC}" stroke="${C.green}" stroke-width="2" stroke-dasharray="${o.animate?'0':'6 4'}"/>`;
      s+=T(ox+(b+ap)*S/2+10,oy-h*S-16,'两个完全一样的三角形 → 平行四边形',{c:C.green,fs:12});
    }
    s+=dimH(ox,ox+b*S,oy+22,'底 '+b+u);
    if(o.area) s+=T(ox+b*S/2,oy-h*S/3,'S = '+n2(b*h/2)+' '+u+'²',{c:C.navy,fs:14.5});
    if(o.labels) s+=T(A[0]-12,A[1]+4,'A',{a:'end'})+T(B[0]+12,B[1]+4,'B',{a:'start'})+T(Cp[0],Cp[1]-14,'C');
    return SVG(W,H,s);
  },
  /* ---------- 梯形 ---------- */
  trapezoid(o){
    o=o||{}; const a=o.a||4,b=o.b||8,h=o.h||4,off=o.off==null?1.5:o.off,u=o.unit||'cm';
    const S=o.scale||32, ox=50, oy=28+h*S+34, W=Math.max(320,(b+off)*S+130), H=oy+34;
    const P=[[ox,oy],[ox+b*S,oy],[ox+(off+a)*S,oy-h*S],[ox+off*S,oy-h*S]];
    let s=arrowDefs();
    if(o.grid) s+=gridBg(20,20,W-40,H-50,S/2,'rgba(59,109,255,.13)');
    s+=`<polygon points="${P.map(p=>p.join(',')).join(' ')}" fill="${C.fillD}" stroke="${C.orange}" stroke-width="2.4" stroke-linejoin="round"/>`;
    if(o.showHeight!==false){
      const hx=ox+off*S;
      s+=`<line x1="${hx}" y1="${oy}" x2="${hx}" y2="${oy-h*S}" stroke="${C.blue}" stroke-width="2" stroke-dasharray="6 4"/>`+rightAngle(hx,oy,1,-1);
      s+=T(hx+16,oy-h*S/2,'高 '+h,{c:C.blue,fs:12.5,a:'start'});
    }
    if(o.double){
      const Q=[[ox+(off+a)*S,oy-h*S],[ox+b*S,oy],[ox+(b+a+ (b-off-a))*S,oy-h*S]];
      s+=`<polygon points="${ox+(off+a)*S},${oy-h*S} ${ox+b*S},${oy} ${ox+(b+off+a)*S},${oy-h*S} ${ox+(b+off)*S},${oy}" fill="${C.fillC}" stroke="${C.green}" stroke-width="1.8" stroke-dasharray="6 4" opacity=".85"/>`;
      s+=T(ox+(b+a)*S/2+20,oy-h*S-16,'两个完全一样的梯形 → 平行四边形',{c:C.green,fs:12});
    }
    s+=dimH(ox+off*S,ox+(off+a)*S,oy-h*S-16,'上底 '+a+u);
    s+=dimH(ox,ox+b*S,oy+22,'下底 '+b+u);
    if(o.area) s+=T(ox+b*S/2,oy-h*S/2.4,'S = '+n2((a+b)*h/2)+' '+u+'²',{c:C.navy,fs:14.5});
    return SVG(W,H,s);
  },
  /* ---------- 组合图形 ---------- */
  composite(o){
    o=o||{}; const k=o.kind||'L', S=o.scale||26, ox=46, oy=250;
    let s=arrowDefs(), poly=[], dims='', W=380,H=300, area=0, note='';
    if(k==='L'){
      const w=o.w||10,h=o.h||8,cw=o.cw||4,ch=o.ch||4;
      poly=[[0,0],[w,0],[w,h-ch],[w-cw,h-ch],[w-cw,h],[0,h]];
      area=w*h-cw*ch; note='大长方形 − 缺口';
      dims=dimH(ox,ox+w*S,oy+22,w+' m')+dimV(oy-h*S,oy,ox-20,h+' m')
        +T(ox+(w-cw/2)*S,oy-(h-ch/2)*S,cw+'×'+ch,{c:C.red,fs:12});
      s+=`<rect x="${ox+(w-cw)*S}" y="${oy-h*S}" width="${cw*S}" height="${ch*S}" fill="rgba(255,77,94,.14)" stroke="${C.red}" stroke-dasharray="5 4"/>`;
    } else if(k==='house'){
      const w=o.w||8,h=o.h||5,th=o.th||3;
      poly=[[0,0],[w,0],[w,h],[w/2,h+th],[0,h]];
      area=w*h+w*th/2; note='长方形 + 三角形';
      dims=dimH(ox,ox+w*S,oy+22,w+' m')+dimV(oy-h*S,oy,ox-20,h+' m')
        +`<line x1="${ox+w*S/2}" y1="${oy-h*S}" x2="${ox+w*S/2}" y2="${oy-(h+th)*S}" stroke="${C.magenta}" stroke-dasharray="5 4" stroke-width="1.8"/>`
        +T(ox+w*S/2+18,oy-(h+th/2)*S,th+' m',{c:C.magenta,a:'start',fs:12});
      s+=`<line x1="${ox}" y1="${oy-h*S}" x2="${ox+w*S}" y2="${oy-h*S}" stroke="${C.green}" stroke-dasharray="6 4" stroke-width="1.6"/>`;
      H=oy+40;
    } else {
      const a=o.a||10,b=o.b||6,h=o.h||4;
      poly=[[0,0],[a,0],[a,h],[0,b]];
      area=(b+h)*a/2; note='梯形（也可拆成长方形+三角形）';
      dims=dimH(ox,ox+a*S,oy+22,a+' m')+dimV(oy-b*S,oy,ox-20,b+' m')+dimV(oy-h*S,oy,ox+a*S+22,h+' m');
    }
    const pts=poly.map(p=>(ox+p[0]*S)+','+(oy-p[1]*S)).join(' ');
    s+=`<polygon points="${pts}" fill="${C.fillA}" stroke="${C.blue}" stroke-width="2.4" stroke-linejoin="round"/>`+dims;
    if(o.showArea) s+=T(ox+5*S,oy-1.2*S,'S = '+n2(area)+' m²',{c:C.navy,fs:15});
    s+=T(190,20,note,{c:C.tx2,fs:12.5,c:'#4b5474'});
    return SVG(W,Math.max(H,oy+40),s);
  },
  /* ---------- 长方体 / 正方体（斜二测 + 展开图 + 单位小方块） ---------- */
  cuboid(o){
    o=o||{}; const l=o.l||5,w=o.w||3,h=o.h||4,u=o.unit||'cm',mode=o.mode||'solid';
    if(mode==='net') return Fig.cuboidNet(l,w,h,u);
    const S=o.scale||26, k=.48;
    const px=(x,y,z)=>[60+ (x+z*k)*S, 250-(y+z*k*.86)*S];
    const V={
      A:px(0,0,0),B:px(l,0,0),Cc:px(l,h,0),D:px(0,h,0),
      E:px(0,0,w),F:px(l,0,w),G:px(l,h,w),Hh:px(0,h,w)
    };
    const W=Math.max(320,60+(l+w*k)*S+90), H=290;
    let s=arrowDefs();
    const face=(a,b,c,d,fill)=>`<polygon points="${a} ${b} ${c} ${d}" fill="${fill}" stroke="${C.navy}" stroke-width="2" stroke-linejoin="round"/>`;
    s+=face(V.D,V.Cc,V.G,V.Hh,'rgba(34,211,238,.22)');      // top
    s+=face(V.B,V.Cc,V.G,V.F,'rgba(240,71,156,.16)');        // right
    s+=face(V.A,V.B,V.Cc,V.D,'rgba(59,109,255,.20)');        // front
    s+=`<path d="M ${V.A} L ${V.E} L ${V.Hh} M ${V.E} L ${V.F}" fill="none" stroke="${C.navy}" stroke-width="1.4" stroke-dasharray="5 4" opacity=".65"/>`;
    if(o.cubes){
      for(let i=1;i<l;i++){const a=px(i,0,0),b=px(i,h,0);s+=`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${C.blue}" stroke-width=".8" opacity=".45"/>`;}
      for(let j=1;j<h;j++){const a=px(0,j,0),b=px(l,j,0);s+=`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${C.blue}" stroke-width=".8" opacity=".45"/>`;}
      for(let j=1;j<h;j++){const a=px(0,j,0),b=px(0,j,w);s+=`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${C.cyan}" stroke-width=".8" opacity=".5"/>`;}
    }
    s+=dimH(V.A[0],V.B[0],V.A[1]+24,'长 '+l+u);
    s+=dimV(V.D[1],V.A[1],V.A[0]-22,'高 '+h+u);
    const m1=[(V.B[0]+V.F[0])/2,(V.B[1]+V.F[1])/2];
    s+=T(m1[0]+26,m1[1]+14,'宽 '+w+u,{c:C.navy,fs:12.5,rot:-30});
    if(o.labels){ s+=T(V.G[0]+6,V.G[1]-14,'顶点',{fs:11.5,c:'#4b5474'}); }
    if(o.result) s+=T(W/2,26,o.result,{c:C.navy,fs:14.5});
    return SVG(W,H,s);
  },
  cuboidNet(l,w,h,u){
    const S=22,ox=70,oy=40;
    const R=(x,y,ww,hh,f,t)=>`<rect x="${ox+x*S}" y="${oy+y*S}" width="${ww*S}" height="${hh*S}" fill="${f}" stroke="${C.navy}" stroke-width="1.8"/>`+(t?T(ox+(x+ww/2)*S,oy+(y+hh/2)*S,t,{fs:11.5}):'');
    let s=R(w,0,l,h,C.fillA,'前 '+l+'×'+h);
    s+=R(w,h,l,w,'rgba(34,211,238,.22)','下 '+l+'×'+w);
    s+=R(w,h+w,l,h,'rgba(59,109,255,.12)','后 '+l+'×'+h);
    s+=R(w,h+w+h,l,w,'rgba(34,211,238,.12)','上 '+l+'×'+w);
    s+=R(0,h,w,h,'rgba(240,71,156,.16)','左 '+w+'×'+h);
    s+=R(w+l,h,w,h,'rgba(240,71,156,.16)','右 '+w+'×'+h);
    s+=T(ox+(w+l/2)*S,oy-16,'展开图：6 个面，相对的面完全相同',{c:'#4b5474',fs:12.5});
    const W=ox*2+(2*w+l)*S, H=oy+ (2*h+2*w)*S+30;
    return SVG(Math.max(340,W),H,s);
  },
  /* ---------- 观察物体：小方块堆 + 三视图 ---------- */
  views(o){
    const g=o.grid||[[2,1],[1,1]]; // g[行][列] = 高度，行0在最前
    const rows=g.length, cols=g[0].length, S=o.scale||24, k=.5;
    const ox=40, oy=150;
    const px=(x,y,z)=>[ox+(x+z*k)*S, oy-(y+z*k*.86)*S];
    let s='';
    for(let r=rows-1;r>=0;r--) for(let c=0;c<cols;c++){
      const hh=g[r][c]; if(!hh) continue;
      for(let y=0;y<hh;y++){
        const z=rows-1-r;
        const A=px(c,y,z),B=px(c+1,y,z),Cc=px(c+1,y+1,z),D=px(c,y+1,z),F=px(c+1,y,z+1),G=px(c+1,y+1,z+1),Hh=px(c,y+1,z+1);
        s+=`<polygon points="${D} ${Cc} ${G} ${Hh}" fill="rgba(34,211,238,.35)" stroke="${C.navy}" stroke-width="1.2"/>`;
        s+=`<polygon points="${B} ${Cc} ${G} ${F}" fill="rgba(240,71,156,.22)" stroke="${C.navy}" stroke-width="1.2"/>`;
        s+=`<polygon points="${A} ${B} ${Cc} ${D}" fill="rgba(59,109,255,.28)" stroke="${C.navy}" stroke-width="1.2"/>`;
      }
    }
    s+=T(ox+cols*S/2+20,oy+26,'立体图',{c:'#4b5474',fs:12});
    const cell=17, gx=ox+cols*S+rows*S*k+50;
    const draw=(title,mat,x,y)=>{
      let t=T(x+mat[0].length*cell/2,y-12,title,{fs:12,c:C.navy});
      mat.forEach((row,i)=>row.forEach((v,j)=>{
        t+=`<rect x="${x+j*cell}" y="${y+i*cell}" width="${cell}" height="${cell}" fill="${v?'rgba(59,109,255,.55)':'#fff'}" stroke="${C.navy}" stroke-width="1"/>`;
      }));
      return t;
    };
    const maxH=Math.max(...g.flat());
    const frontM=[],leftM=[],topM=[];
    for(let y=maxH-1;y>=0;y--){ frontM.push(g[0].map((_,c)=>Math.max(...g.map(r=>r[c]))>y?1:0)); }
    for(let y=maxH-1;y>=0;y--){ leftM.push(g.map(r=>Math.max(...r)>y?1:0)); }
    for(let r=0;r<rows;r++) topM.push(g[r].map(v=>v>0?1:0));
    let gy=40;
    if(o.show&&o.show.indexOf('front')>=0){ s+=draw('从正面看',frontM,gx,gy); gy+=frontM.length*cell+34; }
    if(o.show&&o.show.indexOf('left')>=0){ s+=draw('从左面看',leftM,gx,gy); gy+=leftM.length*cell+34; }
    if(o.show&&o.show.indexOf('top')>=0){ s+=draw('从上面看',topM,gx,gy); gy+=topM.length*cell+30; }
    const W=gx+cols*cell+40, H=Math.max(220,gy,oy+50);
    return SVG(Math.max(330,W),H,s);
  },
  /* ---------- 图形的运动：平移 / 轴对称 / 旋转 ---------- */
  motion(o){
    const N=o.n||12, S=o.scale||24, pad=24, W=N*S+pad*2, H=N*S+pad*2;
    const shape=o.shape||[[2,2],[5,2],[5,4],[3,5]];
    const X=v=>pad+v*S, Y=v=>pad+(N-v)*S;
    const path=p=>p.map(q=>X(q[0])+','+Y(q[1])).join(' ');
    let s=arrowDefs()+gridBg(pad,pad,N*S,N*S,S,'rgba(59,109,255,.18)');
    for(let i=0;i<=N;i+=2){ s+=T(X(i),pad+N*S+13,i,{fs:10,c:'#7b839f'}); s+=T(pad-12,Y(i),i,{fs:10,c:'#7b839f'}); }
    const mode=o.mode||'translate';
    let out=[];
    if(mode==='translate'){
      const dx=o.dx==null?4:o.dx, dy=o.dy==null?2:o.dy;
      out=shape.map(p=>[p[0]+dx,p[1]+dy]);
      if(!o.hideOut) for(let i=0;i<shape.length;i++){
        s+=`<line x1="${X(shape[i][0])}" y1="${Y(shape[i][1])}" x2="${X(out[i][0])}" y2="${Y(out[i][1])}" stroke="${C.green}" stroke-width="1.2" stroke-dasharray="4 3" marker-end="url(#ar)"/>`;
      }
      if(!o.hideOut) s+=T(W/2,pad-8,`向右 ${dx} 格，向上 ${dy} 格`,{fs:12,c:C.green});
    } else if(mode==='reflect'){
      const ax=o.axis==null?6:o.axis;
      out=shape.map(p=>[2*ax-p[0],p[1]]);
      s+=`<line x1="${X(ax)}" y1="${pad}" x2="${X(ax)}" y2="${pad+N*S}" stroke="${C.magenta}" stroke-width="2.2" stroke-dasharray="8 5"/>`;
      s+=T(X(ax),pad-8,'对称轴',{fs:12,c:C.magenta});
      if(!o.hideOut) shape.forEach((p,i)=>{ s+=`<line x1="${X(p[0])}" y1="${Y(p[1])}" x2="${X(out[i][0])}" y2="${Y(out[i][1])}" stroke="${C.violet}" stroke-width="1" stroke-dasharray="3 3"/>`; });
    } else {
      const cx=o.cx==null?6:o.cx, cy=o.cy==null?6:o.cy;
      const sign=(o.dir==='ccw')?1:-1, ang=sign*(o.angle==null?90:o.angle)*Math.PI/180;
      out=shape.map(p=>{const x=p[0]-cx,y=p[1]-cy;return [n2(cx+x*Math.cos(ang)-y*Math.sin(ang)),n2(cy+x*Math.sin(ang)+y*Math.cos(ang))];});
      s+=`<circle cx="${X(cx)}" cy="${Y(cy)}" r="4.5" fill="${C.magenta}"/>`+T(X(cx)+22,Y(cy)+14,'O 旋转中心',{fs:11.5,c:C.magenta,a:'start'});
      if(!o.hideOut) s+=`<path d="M ${X(cx)+34} ${Y(cy)} A 34 34 0 0 0 ${X(cx)+34*Math.cos(ang)} ${Y(cy)-34*Math.sin(ang)}" fill="none" stroke="${C.magenta}" stroke-width="1.6" marker-end="url(#arR)"/>`;
      s+=T(W/2,pad-8,`绕 O ${o.angle==null?90:o.angle}° ${o.dir==='ccw'?'逆':'顺'}时针`,{fs:12,c:C.magenta});
    }
    s+=`<polygon points="${path(shape)}" fill="${C.fillA}" stroke="${C.blue}" stroke-width="2.2"/>`;
    if(!o.hideOut) s+=`<polygon points="${path(out)}" fill="${C.fillC}" stroke="${C.green}" stroke-width="2.2" ${o.ghost?'opacity=".55"':''}/>`;
    shape.forEach((p,i)=>{ s+=T(X(p[0])-9,Y(p[1])-9,'ABCD'[i]||'',{fs:11,c:C.blue}); if(!o.hideOut) s+=T(X(out[i][0])+10,Y(out[i][1])-9,('ABCD'[i]||'')+'′',{fs:11,c:'#3f7d20'}); });
    return SVG(W,H,s);
  },
  /* ---------- 分数模型 ---------- */
  fracBar(o){
    const parts=o.parts||4, sh=o.shaded==null?1:o.shaded, W=o.w||330, bh=o.bh||44, pad=16;
    let s='', rows=[];
    rows.push({p:parts,s:sh,c:C.blue,f:C.fillA,lab:o.label||`${sh}/${parts}`});
    if(o.parts2) rows.push({p:o.parts2,s:o.shaded2==null?1:o.shaded2,c:C.magenta,f:C.fillB,lab:o.label2||`${o.shaded2}/${o.parts2}`});
    if(o.parts3) rows.push({p:o.parts3,s:o.shaded3==null?1:o.shaded3,c:C.green,f:C.fillC,lab:o.label3||`${o.shaded3}/${o.parts3}`});
    rows.forEach((r,i)=>{
      const y=pad+i*(bh+30), bw=W-pad*2;
      for(let k=0;k<r.p;k++){
        s+=`<rect x="${pad+k*bw/r.p}" y="${y}" width="${bw/r.p}" height="${bh}" fill="${k<r.s?r.f:'#fff'}" stroke="${r.c}" stroke-width="1.6"/>`;
      }
      s+=T(W/2,y+bh+15,r.lab,{c:r.c,fs:13.5});
      s+=T(pad-6,y+bh/2,'1',{c:'#7b839f',fs:11,a:'end'});
    });
    return SVG(W,pad+rows.length*(bh+30),s);
  },
  fracCircle(o){
    const p=o.parts||6, sh=o.shaded==null?2:o.shaded, r=o.r||62, cx=80, cy=80;
    let s='';
    for(let i=0;i<p;i++){
      const a0=(i/p)*2*Math.PI-Math.PI/2, a1=((i+1)/p)*2*Math.PI-Math.PI/2;
      const x0=cx+r*Math.cos(a0),y0=cy+r*Math.sin(a0),x1=cx+r*Math.cos(a1),y1=cy+r*Math.sin(a1);
      s+=`<path d="M ${cx} ${cy} L ${n2(x0)} ${n2(y0)} A ${r} ${r} 0 0 1 ${n2(x1)} ${n2(y1)} Z" fill="${i<sh?C.fillA:'#fff'}" stroke="${C.blue}" stroke-width="1.6"/>`;
    }
    s+=T(cx,cy+r+22,o.label||`${sh}/${p}`,{c:C.navy,fs:14});
    return SVG(160,180,s);
  },
  numberLine(o){
    const from=o.from==null?0:o.from, to=o.to==null?1:o.to, step=o.step||.1, W=o.w||420, y=64, pad=34;
    const X=v=>pad+(v-from)/(to-from)*(W-pad*2);
    let s=arrowDefs()+`<line x1="${pad-8}" y1="${y}" x2="${W-pad+10}" y2="${y}" stroke="${C.navy}" stroke-width="2" marker-end="url(#ar)"/>`;
    const cnt=Math.round((to-from)/step);
    for(let i=0;i<=cnt;i++){
      const v=n2(from+i*step), big=o.major&&Math.abs(v%o.major)<1e-9;
      s+=`<line x1="${X(v)}" y1="${y-(big?9:5)}" x2="${X(v)}" y2="${y+(big?9:5)}" stroke="${C.navy}" stroke-width="${big?1.8:1}"/>`;
      if(big||cnt<=12) s+=T(X(v),y+22,o.fmt?o.fmt(v):v,{fs:11.5,c:'#4b5474'});
    }
    (o.marks||[]).forEach((m,i)=>{
      s+=`<circle cx="${X(m.v)}" cy="${y}" r="5.5" fill="${m.c||C.magenta}"/>`;
      s+=T(X(m.v),y-22,m.t,{c:m.c||C.magenta,fs:13});
    });
    if(o.caption) s+=T(W/2,y+48,o.caption,{c:'#4b5474',fs:12});
    return SVG(W,o.caption?100:86,s);
  },
  /* ---------- 小数：面积模型 / 位值表 ---------- */
  decGrid(o){
    const cols=o.cols||10, rows=o.rows||10, cw=o.cw||.3, ch=o.ch||.4, S=18, pad=30;
    const W=pad*2+cols*S+70, H=pad+rows*S+52;
    let s=arrowDefs();
    for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
      const on=(j<Math.round(cw*cols))&&(i<Math.round(ch*rows));
      s+=`<rect x="${pad+j*S}" y="${pad+i*S}" width="${S}" height="${S}" fill="${on?'rgba(59,109,255,.42)':'#fff'}" stroke="${C.grid}" stroke-width=".9"/>`;
    }
    s+=`<rect x="${pad}" y="${pad}" width="${cols*S}" height="${rows*S}" fill="none" stroke="${C.navy}" stroke-width="2"/>`;
    s+=dimH(pad,pad+Math.round(cw*cols)*S,pad+rows*S+18,cw,{color:C.blue});
    s+=dimV(pad,pad+Math.round(ch*rows)*S,pad-14,ch,{color:C.magenta});
    s+=T(pad+cols*S/2,pad-14,'整体 “1” = 100 个小格',{fs:11.5,c:'#4b5474'});
    if(o.result) s+=T(W/2,H-12,o.result,{c:C.navy,fs:14});
    return SVG(W,H,s);
  },
  placeValue(o){
    const v=o.value==null?3.05:o.value, digits=String(v).split('');
    const cw=52,pad=20,W=pad*2+digits.length*cw,H=126;
    let s='',x=pad;
    digits.forEach(d=>{
      const isDot=d==='.';
      s+=`<rect x="${x}" y="34" width="${isDot?18:cw}" height="44" rx="7" fill="${isDot?'transparent':C.fillA}" stroke="${isDot?'transparent':C.blue}" stroke-width="1.5"/>`;
      s+=T(x+(isDot?9:cw/2),56,d,{fs:isDot?22:19,c:C.navy});
      x+=isDot?18:cw;
    });
    const names=o.names||[];
    x=pad; let k=0;
    digits.forEach(d=>{ const isDot=d==='.'; if(!isDot){ s+=T(x+cw/2,92,names[k]||'',{fs:11,c:'#4b5474'}); k++; } x+=isDot?18:cw; });
    s+=T(W/2,18,o.title||'数位顺序表',{fs:12.5,c:C.navy});
    return SVG(Math.max(240,W),H,s);
  },
  /* ---------- 天平（方程 / 找次品） ---------- */
  balance(o){
    const W=360,H=210,cx=180,tilt=o.tilt||0;
    const rad=tilt*Math.PI/180, arm=118;
    const lx=cx-arm*Math.cos(rad), ly=70+arm*Math.sin(rad), rx=cx+arm*Math.cos(rad), ry=70-arm*Math.sin(rad);
    let s=`<path d="M ${cx-34} 186 L ${cx+34} 186 L ${cx+10} 150 L ${cx-10} 150 Z" fill="${C.navy}"/>`;
    s+=`<line x1="${cx}" y1="150" x2="${cx}" y2="70" stroke="${C.navy}" stroke-width="6" stroke-linecap="round"/>`;
    s+=`<line x1="${lx}" y1="${ly}" x2="${rx}" y2="${ry}" stroke="${C.navy}" stroke-width="5" stroke-linecap="round"/>`;
    s+=`<circle cx="${cx}" cy="70" r="7" fill="${C.magenta}"/>`;
    const pan=(x,y,txt,col)=>{
      let t=`<line x1="${x}" y1="${y}" x2="${x}" y2="${y+26}" stroke="${C.navy}" stroke-width="1.6"/>`;
      t+=`<path d="M ${x-52} ${y+26} L ${x+52} ${y+26} L ${x+40} ${y+58} L ${x-40} ${y+58} Z" fill="${col}" stroke="${C.navy}" stroke-width="1.8"/>`;
      t+=T(x,y+44,txt,{fs:14,c:C.navy});
      return t;
    };
    s+=pan(lx,ly,o.left||'x + 3',C.fillA)+pan(rx,ry,o.right||'8',C.fillC);
    s+=T(cx,200,o.caption||'天平两边同时加、减、乘、除同一个数（0除外），仍然平衡',{fs:11.5,c:'#4b5474'});
    return SVG(W,H,s);
  },
  /* ---------- 植树问题 ---------- */
  trees(o){
    const n=o.n||5, mode=o.mode||'both', W=420,H=120,pad=40,span=W-pad*2;
    const gaps=mode==='both'?n-1:(mode==='one'?n:n+1);
    let s=arrowDefs();
    s+=`<line x1="${pad}" y1="86" x2="${W-pad}" y2="86" stroke="${C.navy}" stroke-width="3"/>`;
    const pos=[];
    for(let i=0;i<n;i++){
      const t=mode==='both'?i/(n-1):(mode==='one'?(i+.0)/n:(i+1)/(n+1));
      pos.push(pad+t*span);
    }
    if(mode==='both'){pos[0]=pad;pos[n-1]=W-pad;}
    if(mode==='none'){for(let i=0;i<n;i++)pos[i]=pad+(i+1)*span/(n+1);}
    pos.forEach(x=>{
      s+=`<path d="M ${x} 86 L ${x} 62" stroke="#7c4a12" stroke-width="3.4"/>`;
      s+=`<circle cx="${x}" cy="52" r="13" fill="rgba(18,185,129,.35)" stroke="${C.green}" stroke-width="1.8"/>`;
    });
    for(let i=0;i<pos.length-1;i++){
      s+=dimH(pos[i],pos[i+1],104,o.gapLabel||'间隔',{color:C.blue});
    }
    const title={both:'两端都栽：棵数 = 间隔数 + 1',one:'只栽一端：棵数 = 间隔数',none:'两端都不栽：棵数 = 间隔数 − 1'}[mode];
    s+=T(W/2,20,o.noRule?'先数一数：树与间隔怎样一一对应？':title,{fs:13,c:o.noRule?'#4b5474':C.navy});
    return SVG(W,H,s);
  },
  /* ---------- 因数阵列 / 韦恩图 ---------- */
  array(o){
    const r=o.rows||3,c=o.cols||6,S=26,pad=26,W=pad*2+c*S+70,H=pad*2+r*S+20;
    let s='';
    for(let i=0;i<r;i++)for(let j=0;j<c;j++) s+=`<circle cx="${pad+j*S+S/2}" cy="${pad+i*S+S/2}" r="9" fill="${C.fillA}" stroke="${C.blue}" stroke-width="1.6"/>`;
    s+=T(pad+c*S/2,pad+r*S+12,c+' 列',{fs:12,c:C.navy});
    s+=T(pad+c*S+30,pad+r*S/2,r+' 行',{fs:12,c:C.navy});
    s+=T(W/2,14,`${r} × ${c} = ${r*c}`,{fs:13,c:C.magenta});
    return SVG(Math.max(240,W),H,s);
  },
  venn(o){
    const W=340,H=190;
    let s=`<circle cx="130" cy="95" r="72" fill="rgba(59,109,255,.18)" stroke="${C.blue}" stroke-width="2"/>`;
    s+=`<circle cx="215" cy="95" r="72" fill="rgba(240,71,156,.16)" stroke="${C.magenta}" stroke-width="2"/>`;
    s+=T(88,32,o.la||'18的因数',{fs:12.5,c:C.blue})+T(258,32,o.lb||'24的因数',{fs:12.5,c:C.magenta});
    s+=T(92,95,(o.left||[]).join(' '),{fs:12.5})+T(172,95,(o.mid||[]).join(' '),{fs:12.5,c:C.violet})+T(255,95,(o.right||[]).join(' '),{fs:12.5});
    if(o.caption) s+=T(W/2,178,o.caption,{fs:12,c:'#4b5474'});
    return SVG(W,H,s);
  },
  spinner(o){
    const sec=o.sectors||[{n:3,c:C.blue,t:'红'},{n:2,c:C.amber,t:'黄'},{n:1,c:C.green,t:'绿'}];
    const total=sec.reduce((a,b)=>a+b.n,0), r=70,cx=90,cy=90;
    let s='',a=-Math.PI/2;
    sec.forEach(x=>{
      const a1=a+x.n/total*2*Math.PI;
      s+=`<path d="M ${cx} ${cy} L ${n2(cx+r*Math.cos(a))} ${n2(cy+r*Math.sin(a))} A ${r} ${r} 0 ${x.n/total>.5?1:0} 1 ${n2(cx+r*Math.cos(a1))} ${n2(cy+r*Math.sin(a1))} Z" fill="${x.c}" opacity=".72" stroke="#fff" stroke-width="2"/>`;
      const am=(a+a1)/2;
      s+=T(cx+r*.62*Math.cos(am),cy+r*.62*Math.sin(am),x.t,{fs:13,c:'#fff'});
      a=a1;
    });
    s+=`<circle cx="${cx}" cy="${cy}" r="6" fill="${C.navy}"/>`;
    s+=`<line x1="${cx}" y1="${cy}" x2="${cx}" y2="${cy-r-12}" stroke="${C.navy}" stroke-width="3" marker-end="url(#ar)"/>`;
    return arrowDefs()+SVG(180,190,s);
  },
  /* ---------- 应用题线段图 ---------- */
  segDiagram(o){
    const rows=o.rows||[{label:'甲',parts:1,value:'x'},{label:'乙',parts:3,value:'3x'}];
    const W=420, pad=64, bh=26, gap=22, unit=(W-pad-60)/Math.max(...rows.map(r=>r.parts));
    let s=arrowDefs();
    rows.forEach((r,i)=>{
      const y=30+i*(bh+gap);
      s+=T(pad-12,y+bh/2,r.label,{a:'end',fs:13,c:C.navy});
      for(let k=0;k<r.parts;k++){
        s+=`<rect x="${pad+k*unit}" y="${y}" width="${unit-3}" height="${bh}" rx="4" fill="${i%2?C.fillB:C.fillA}" stroke="${i%2?C.magenta:C.blue}" stroke-width="1.6"/>`;
        if(r.parts<=6) s+=T(pad+k*unit+(unit-3)/2,y+bh/2,r.seg||r.value,{fs:11.5,c:C.navy});
      }
      if(r.note) s+=T(pad+r.parts*unit+8,y+bh/2,r.note,{a:'start',fs:12,c:'#4b5474'});
    });
    if(o.total){
      const y=30+rows.length*(bh+gap)-8;
      s+=`<path d="M ${pad} ${y} L ${pad} ${y+8} L ${W-40} ${y+8} L ${W-40} ${y}" fill="none" stroke="${C.green}" stroke-width="1.6"/>`;
      s+=T((pad+W-40)/2,y+22,o.total,{fs:12.5,c:'#046c4e'});
    }
    return SVG(W,30+rows.length*(bh+gap)+(o.total?36:8),s);
  },
  /* ---------- 统计图（题目 & 数据） ---------- */
  bars(o){
    const data=o.data||[4,7,5,9], labels=o.labels||['一','二','三','四'];
    const W=o.w||420,H=o.h||240,pad=42,bw=(W-pad-20)/data.length;
    const max=o.max||Math.ceil(Math.max(...data)*1.2)||10;
    let s=`<line x1="${pad}" y1="${H-34}" x2="${W-12}" y2="${H-34}" stroke="${C.navy}" stroke-width="1.6"/><line x1="${pad}" y1="18" x2="${pad}" y2="${H-34}" stroke="${C.navy}" stroke-width="1.6"/>`;
    for(let i=0;i<=4;i++){
      const v=max*i/4, y=H-34-(H-58)*i/4;
      s+=`<line x1="${pad}" y1="${y}" x2="${W-12}" y2="${y}" stroke="${C.grid}" stroke-width="1"/>`+T(pad-8,y,n2(v),{fs:10.5,a:'end',c:'#7b839f'});
    }
    data.forEach((v,i)=>{
      const hh=(H-58)*v/max, x=pad+i*bw+bw*.22;
      s+=`<rect x="${x}" y="${H-34-hh}" width="${bw*.56}" height="${hh}" rx="4" fill="${SERIES[i%8]}" opacity=".85"><animate attributeName="height" from="0" to="${hh}" dur=".7s" fill="freeze"/><animate attributeName="y" from="${H-34}" to="${H-34-hh}" dur=".7s" fill="freeze"/></rect>`;
      s+=T(x+bw*.28,H-34-hh-9,o.showValue===false?'':v,{fs:11.5,c:C.navy});
      s+=T(x+bw*.28,H-20,labels[i],{fs:11.5,c:'#4b5474'});
    });
    if(o.title) s+=T(W/2,12,o.title,{fs:12.5,c:C.navy});
    return SVG(W,H,s);
  },
  lineChart(o){
    const series=o.series||[{name:'甲',data:[3,5,4,7,6]}], labels=o.labels||['周一','周二','周三','周四','周五'];
    const W=o.w||440,H=o.h||250,pad=44;
    const all=series.flatMap(s=>s.data), max=o.max||Math.ceil(Math.max(...all)*1.15)||10, min=o.min||0;
    const X=i=>pad+(W-pad-22)*(labels.length===1?0:i/(labels.length-1));
    const Y=v=>H-36-(H-64)*((v-min)/(max-min));
    let s=`<line x1="${pad}" y1="${H-36}" x2="${W-12}" y2="${H-36}" stroke="${C.navy}" stroke-width="1.6"/><line x1="${pad}" y1="20" x2="${pad}" y2="${H-36}" stroke="${C.navy}" stroke-width="1.6"/>`;
    for(let i=0;i<=4;i++){ const v=min+(max-min)*i/4,y=Y(v); s+=`<line x1="${pad}" y1="${y}" x2="${W-12}" y2="${y}" stroke="${C.grid}"/>`+T(pad-8,y,n2(v),{fs:10.5,a:'end',c:'#7b839f'}); }
    labels.forEach((l,i)=>{ s+=T(X(i),H-20,l,{fs:11,c:'#4b5474'}); });
    series.forEach((se,k)=>{
      const col=se.color||SERIES[k%8];
      const d=se.data.map((v,i)=>(i?'L':'M')+X(i)+' '+Y(v)).join(' ');
      s+=`<path d="${d}" fill="none" stroke="${col}" stroke-width="2.6" stroke-linejoin="round" stroke-dasharray="1000" stroke-dashoffset="1000"><animate attributeName="stroke-dashoffset" from="1000" to="0" dur="1.1s" fill="freeze"/></path>`;
      se.data.forEach((v,i)=>{ s+=`<circle cx="${X(i)}" cy="${Y(v)}" r="4" fill="#fff" stroke="${col}" stroke-width="2.4"/>`; if(o.showValue!==false) s+=T(X(i),Y(v)-13,v,{fs:11,c:col}); });
      s+=`<rect x="${pad+k*84}" y="6" width="11" height="11" rx="3" fill="${col}"/>`+T(pad+k*84+40,12,se.name,{fs:11.5,a:'middle',c:'#4b5474'});
    });
    if(o.title) s+=T(W-70,12,o.title,{fs:11.5,c:'#7b839f'});
    return SVG(W,H,s);
  },
  /* ---------- 小数除法直观（分组） ---------- */
  divModel(o){
    const total=o.total||1.2, per=o.per||.3, cnt=Math.round(total/per*100)/100;
    const W=420,H=130,pad=30,bw=W-pad*2;
    let s=arrowDefs();
    s+=`<rect x="${pad}" y="42" width="${bw}" height="34" rx="6" fill="${C.fillA}" stroke="${C.blue}" stroke-width="1.8"/>`;
    const groups=Math.min(12,Math.round(cnt));
    for(let i=1;i<groups;i++) s+=`<line x1="${pad+bw*i/groups}" y1="42" x2="${pad+bw*i/groups}" y2="76" stroke="${C.magenta}" stroke-width="2" stroke-dasharray="4 3"/>`;
    s+=T(W/2,30,`总共 ${total}`,{fs:13,c:C.navy});
    s+=T(W/2,94,o.hideCount?`每份 ${per} → 可以分成几份？`:`每份 ${per} → 可以分成 ${n2(cnt)} 份`,{fs:13,c:C.magenta});
    if(!o.hideCount) s+=T(W/2,116,'除数变小，商反而变大',{fs:11.5,c:'#4b5474'});
    return SVG(W,H,s);
  },
  /* ---------- 面积单位换算 ---------- */
  unitScale(o){
    const steps=[['平方厘米','cm²',1],['平方分米','dm²',100],['平方米','m²',100],['公顷','ha',10000],['平方千米','km²',100]];
    const W=440,H=150; let s=arrowDefs();
    steps.forEach((st,i)=>{
      const x=20+i*84;
      s+=`<rect x="${x}" y="52" width="74" height="46" rx="10" fill="${i===(o.hi||2)?C.fillD:C.fillA}" stroke="${i===(o.hi||2)?C.amber:C.blue}" stroke-width="1.8"/>`;
      s+=T(x+37,68,st[0],{fs:11.5})+T(x+37,86,st[1],{fs:11,c:'#4b5474'});
      if(i<4) s+=`<line x1="${x+76}" y1="46" x2="${x+82}" y2="46" stroke="${C.navy}" stroke-width="1.4" marker-end="url(#ar)"/>`+(o.hideRates?'':T(x+79,34,'×'+steps[i+1][2],{fs:10.5,c:C.magenta}));
    });
    s+=T(W/2,18,'相邻面积单位的进率（注意：平方米 → 公顷是 10000）',{fs:12,c:C.navy});
    if(!o.hideRates) s+=T(W/2,124,'1 公顷 = 10000 m²   ·   1 km² = 100 公顷 = 1000000 m²',{fs:12,c:'#4b5474'});
    return SVG(W,H,s);
  }
};

/* ============================================================
   Chart — 学习数据可视化
   ============================================================ */
const Chart = {
  ring(pct,size,label,sub){
    size=size||132; const r=size/2-13,cx=size/2,cy=size/2, cir=2*Math.PI*r;
    const col=pct>=85?C.green:pct>=70?C.amber:pct>0?C.red:'#c3c8dc';
    return SVG(size,size+ (sub?18:0),
      `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#e7e9f5" stroke-width="12"/>
       <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${col}" stroke-width="12" stroke-linecap="round"
         stroke-dasharray="${cir}" stroke-dashoffset="${cir*(1-pct/100)}" transform="rotate(-90 ${cx} ${cy})">
         <animate attributeName="stroke-dashoffset" from="${cir}" to="${cir*(1-pct/100)}" dur="1s" fill="freeze"/></circle>`+
      T(cx,cy-4,Math.round(pct)+'%',{fs:26,c:C.navy})+T(cx,cy+17,label||'掌握度',{fs:11.5,c:'#7b839f'})+
      (sub?T(cx,size+8,sub,{fs:11.5,c:'#4b5474'}):''));
  },
  radar(dims,size){
    size=size||260; const cx=size/2,cy=size/2+6,r=size/2-54,N=dims.length;
    const pt=(i,k)=>{const a=-Math.PI/2+i*2*Math.PI/N;return [cx+r*k*Math.cos(a),cy+r*k*Math.sin(a)];};
    let s='';
    [.25,.5,.75,1].forEach(k=>{
      s+=`<polygon points="${dims.map((d,i)=>pt(i,k).map(n2).join(',')).join(' ')}" fill="none" stroke="${C.grid}" stroke-width="1"/>`;
    });
    dims.forEach((d,i)=>{ const p=pt(i,1); s+=`<line x1="${cx}" y1="${cy}" x2="${p[0]}" y2="${p[1]}" stroke="${C.grid}"/>`;
      const q=pt(i,1.3); s+=T(q[0],q[1],d.label,{fs:11.5,c:'#4b5474'});
      const v=pt(i,Math.max(.04,d.v/100)); s+=T(v[0],v[1]-11,Math.round(d.v),{fs:10.5,c:C.blue});
    });
    const poly=dims.map((d,i)=>pt(i,Math.max(.04,d.v/100)).map(n2).join(',')).join(' ');
    s+=`<polygon points="${poly}" fill="rgba(59,109,255,.24)" stroke="${C.blue}" stroke-width="2.4"/>`;
    dims.forEach((d,i)=>{const p=pt(i,Math.max(.04,d.v/100));s+=`<circle cx="${p[0]}" cy="${p[1]}" r="3.6" fill="${C.magenta}"/>`;});
    return SVG(size,size+14,s);
  },
  trend(points,w,h){
    w=w||460;h=h||180; const pad=34;
    if(!points.length) points=[{d:'今天',v:0}];
    const max=100,min=0;
    const X=i=>pad+(w-pad-16)*(points.length===1?.5:i/(points.length-1));
    const Y=v=>h-28-(h-52)*((v-min)/(max-min));
    let s=`<defs><linearGradient id="tg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="rgba(59,109,255,.35)"/><stop offset="1" stop-color="rgba(59,109,255,0)"/></linearGradient></defs>`;
    [0,50,70,85,100].forEach(v=>{ s+=`<line x1="${pad}" y1="${Y(v)}" x2="${w-10}" y2="${Y(v)}" stroke="${v===85?'rgba(18,185,129,.4)':C.grid}" stroke-dasharray="${v===85?'5 4':'0'}"/>`+T(pad-8,Y(v),v,{fs:10,a:'end',c:'#7b839f'}); });
    const d=points.map((p,i)=>(i?'L':'M')+X(i)+' '+Y(p.v)).join(' ');
    s+=`<path d="${d} L ${X(points.length-1)} ${h-28} L ${X(0)} ${h-28} Z" fill="url(#tg)"/>`;
    s+=`<path d="${d}" fill="none" stroke="${C.blue}" stroke-width="2.6" stroke-linejoin="round"/>`;
    const stp=Math.max(1,Math.ceil(points.length/7));
    points.forEach((p,i)=>{ s+=`<circle cx="${X(i)}" cy="${Y(p.v)}" r="3.6" fill="#fff" stroke="${C.blue}" stroke-width="2.2"/>`;
      const last=i===points.length-1, reg=i%stp===0&&(points.length-1-i)>=stp*0.6;
      if(last||reg) s+=T(X(i),h-12,p.d,{fs:10,c:'#7b839f'}); });
    return SVG(w,h,s);
  },
  hbars(items,w){
    w=w||420; const rowh=30, h=items.length*rowh+16, max=Math.max(1,...items.map(i=>i.v));
    let s='';
    items.forEach((it,i)=>{
      const y=10+i*rowh, bw=(w-160)*it.v/max;
      s+=T(6,y+11,it.label,{a:'start',fs:12,c:'#4b5474'});
      s+=`<rect x="118" y="${y}" width="${Math.max(3,bw)}" height="18" rx="6" fill="${it.color||SERIES[i%8]}" opacity=".88"><animate attributeName="width" from="0" to="${Math.max(3,bw)}" dur=".7s" fill="freeze"/></rect>`;
      s+=T(118+Math.max(3,bw)+16,y+9,it.v+(it.suffix||''),{a:'start',fs:12,c:C.navy});
    });
    return SVG(w,h,s);
  },
  donut(items,size){
    size=size||180; const cx=size/2,cy=size/2,r=size/2-16,ir=r*.58;
    const tot=items.reduce((a,b)=>a+b.v,0)||1; let a=-Math.PI/2,s='';
    items.forEach((it,i)=>{
      const a1=a+it.v/tot*2*Math.PI, big=(a1-a)>Math.PI?1:0;
      const p=(ang,rad)=>[n2(cx+rad*Math.cos(ang)),n2(cy+rad*Math.sin(ang))];
      const A=p(a,r),B=p(a1,r),Cc=p(a1,ir),D=p(a,ir);
      s+=`<path d="M ${A} A ${r} ${r} 0 ${big} 1 ${B} L ${Cc} A ${ir} ${ir} 0 ${big} 0 ${D} Z" fill="${it.color||SERIES[i%8]}" opacity=".9" stroke="#fff" stroke-width="1.5"/>`;
      a=a1;
    });
    s+=T(cx,cy-6,tot,{fs:22,c:C.navy})+T(cx,cy+14,'道错题',{fs:11,c:'#7b839f'});
    return SVG(size,size,s);
  },
  stack(days,w,h){
    w=w||460;h=h||150; const pad=28, bw=(w-pad-12)/days.length;
    const max=Math.max(4,...days.map(d=>d.ok+d.no));
    let s='';
    days.forEach((d,i)=>{
      const x=pad+i*bw+bw*.2, u=(h-46)/max;
      s+=`<rect x="${x}" y="${h-26-d.ok*u}" width="${bw*.6}" height="${d.ok*u}" rx="3" fill="${C.green}" opacity=".85"/>`;
      s+=`<rect x="${x}" y="${h-26-(d.ok+d.no)*u}" width="${bw*.6}" height="${d.no*u}" rx="3" fill="${C.red}" opacity=".8"/>`;
      s+=T(x+bw*.3,h-12,d.d,{fs:10,c:'#7b839f'});
    });
    s+=`<rect x="${pad}" y="4" width="10" height="10" rx="3" fill="${C.green}"/>`+T(pad+34,9,'做对',{fs:11,c:'#4b5474'})+`<rect x="${pad+62}" y="4" width="10" height="10" rx="3" fill="${C.red}"/>`+T(pad+96,9,'做错',{fs:11,c:'#4b5474'});
    return SVG(w,h,s);
  }
};
if(typeof module!=='undefined'){ module.exports={Fig,Chart,C,SERIES,n2}; }
