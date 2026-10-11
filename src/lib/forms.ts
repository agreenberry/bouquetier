// @ts-nocheck
/* Bloom heads and along-stem forms. Florist construction comments preserved from the legacy app. */
import { G, deepOf, hue, mix, INK } from './colour'
import { D2R, f2, d, qpt, qtan, clampUp, petalD, P, CIR, line } from './geometry'

/* ---------- bloom heads (local coordinates, centre at 0,0) ---------- */
function sepals(R,rng){let s='';for(const a of[-105,105])s+=P(petalD(R*.55,R*.17,'point'),G.fern,G.stem,.5,'leaf',`rotate(${f2(a+rng.range(-12,12))})`);return s}
function centreFor(c,rng){const h=hue(c.hex);if(c.id.startsWith('butter')||c.id.startsWith('marigold'))return rng.pick([G.stem,'#A3303E']);
  if(h===null)return'#F4D57E';if(h>180&&h<300)return rng.pick(['#F4D57E','#EFA33E']);return rng.pick([G.stem,'#F4D57E'])}
const HEADS={
  peony(R,c,rng){let s=sepals(R,rng);const dp=deepOf(c);
    [[9,1,.58,0],[8,.78,.52,.15],[7,.56,.46,.28],[5,.34,.38,.4]].forEach(([n,lf,wf,lt])=>{const off=rng.range(0,360);
      for(let i=0;i<n;i++){const L=R*lf*rng.range(.88,1.06),fill=mix(c.hex,'#FFFFFF',Math.max(0,lt+rng.range(-.06,.06)));
        s+=P(petalD(L,L*wf,'round'),fill,mix(dp,fill,.2),.6,'petal',`rotate(${f2(off+i*360/n+rng.range(-8,8))})`)}});
    for(let i=0;i<7;i++){const a=rng.range(0,6.283),r=rng.range(0,R*.1);s+=CIR(Math.cos(a)*r,Math.sin(a)*r,R*.035,'#F4D57E','#C99A3A',.4,'centre')}
    return s},
  ranunculus(R,c,rng){let s=sepals(R,rng);const dp=deepOf(c);
    for(let k=0;k<6;k++){const lf=1-k*.15,n=Math.max(4,9-k),off=k*37+rng.range(0,20);
      const base=k<3?mix(c.hex,'#FFFFFF',.04+k*.07):mix(c.hex,dp,(k-2)*.12);
      for(let i=0;i<n;i++){const L=R*lf*rng.range(.94,1.04),fill=mix(base,'#FFFFFF',rng.range(0,.07));
        s+=P(petalD(L,L*.72,'round'),fill,mix(dp,fill,.2),.55,'petal',`rotate(${f2(off+i*360/n)})`)}}
    return s+CIR(0,0,R*.08,mix(G.fern,c.hex,.3),G.stem,.5,'centre')},
  anemone(R,c,rng){let s=sepals(R,rng);const dp=deepOf(c),off=rng.range(0,60);
    for(let i=0;i<6;i++){const a=off+i*60+rng.range(-7,7),L=R*rng.range(.92,1.04),fill=mix(c.hex,'#FFFFFF',rng.range(0,.14));
      s+=P(petalD(L,L*.78,'round'),fill,mix(dp,fill,.2),.6,'petal',`rotate(${f2(a)})`);
      for(const v of[-.18,.18])s+=P(d`M0 ${-L*.3}Q${L*v} ${-L*.6} ${L*v*1.3} ${-L*.82}`,'none',mix(dp,fill,.5),.4,'vein',`rotate(${f2(a)})`)}
    const eye=c.id.startsWith('crimson')?G.stem:INK;s+=CIR(0,0,R*.26,eye,eye,.4,'centre')+CIR(0,0,R*.12,mix(eye,'#8BA0D2',.3),'none',0,'centre');
    for(let i=0;i<20;i++){const a=i*18*D2R;s+=CIR(Math.cos(a)*R*.34,Math.sin(a)*R*.34,R*.03,eye,'none',0,'centre')}return s},
  cosmos(R,c,rng){let s='';const dp=deepOf(c),off=rng.range(0,45);
    for(let i=0;i<8;i++){const a=off+i*45+rng.range(-5,5),L=R*rng.range(.9,1.04),fill=mix(c.hex,'#FFFFFF',rng.range(0,.16));
      s+=P(petalD(L,L*.4,'notch'),fill,mix(dp,fill,.2),.55,'petal',`rotate(${f2(a)})`);
      for(const v of[-.12,0,.12])s+=P(d`M0 ${-L*.25}L${L*v} ${-L*.8}`,'none',mix(dp,fill,.45),.35,'vein',`rotate(${f2(a)})`)}
    const ctr=centreFor(c,rng);s+=CIR(0,0,R*.2,ctr,line(ctr),.5,'centre');
    for(let i=0;i<9;i++){const a=rng.range(0,6.283),r=rng.range(0,R*.13);s+=CIR(Math.cos(a)*r,Math.sin(a)*r,R*.025,line(ctr),'none',0,'centre')}return s},
  daisy(R,c,rng){let s='';const pet=mix(c.hex,'#FFFFFF',.6),off=rng.range(0,22);
    for(let i=0;i<16;i++){const L=R*rng.range(.88,1.05);s+=P(petalD(L,L*.16,'round'),pet,mix(deepOf(c),pet,.35),.45,'petal',`rotate(${f2(off+i*22.5)})`)}
    s+=CIR(0,0,R*.24,'#F4D57E','#C99A3A',.5,'centre');
    for(let i=0;i<14;i++){const a=rng.range(0,6.283),r=rng.range(0,R*.18);s+=CIR(Math.cos(a)*r,Math.sin(a)*r,R*.025,'#EFA33E','none',0,'centre')}return s},
  tulip(R,c,rng){const dp=deepOf(c),back=mix(c.hex,dp,.25),f1=mix(c.hex,'#FFFFFF',rng.range(0,.08)),fr=mix(c.hex,'#FFFFFF',.18);
    return P(d`M0 ${R*.5}C${R*.55} ${R*.35} ${R*.5} ${-R*.55} ${R*.12} ${-R*.95}C0 ${-R*.75} 0 ${-R*.75} ${-R*.12} ${-R*.95}C${-R*.5} ${-R*.55} ${-R*.55} ${R*.35} 0 ${R*.5}Z`,back,line(back),.6,'petal')
      +P(d`M${R*.05} ${R*.55}C${-R*.6} ${R*.5} ${-R*.72} ${-R*.25} ${-R*.42} ${-R*.82}C${-R*.2} ${-R*.5} ${R*.02} ${-R*.2} ${R*.12} ${R*.1}Z`,f1,line(f1),.6,'petal')
      +P(d`M${-R*.05} ${R*.55}C${R*.6} ${R*.5} ${R*.72} ${-R*.25} ${R*.42} ${-R*.82}C${R*.2} ${-R*.5} ${-R*.02} ${-R*.2} ${-R*.12} ${R*.1}Z`,fr,line(fr),.6,'petal')}
};
const TOPDOWN=new Set(['peony','ranunculus','anemone','cosmos','daisy']);

/* ---------- forms that grow along a stem (global coordinates) ---------- */
function spike(b0,c0,t0,sz,col,rng,kind){let s='';
  if(kind==='veronica'){const n=30;for(let i=0;i<n;i++){const u=i/(n-1),t=.52+.48*u,p=qpt(b0,c0,t0,t),a=qtan(b0,c0,t0,t),pr=(a+90)*D2R,z=sz*(1-.65*u)*.34,o=rng.range(-1,1)*z*1.3;
      const fill=mix(col.hex,'#FFFFFF',u*.35+rng.range(0,.08)),x=p.x+Math.cos(pr)*o,y=p.y+Math.sin(pr)*o;
      s+=`<ellipse class="petal" cx="${f2(x)}" cy="${f2(y)}" rx="${f2(z*.55)}" ry="${f2(z)}" fill="${fill}" stroke="${line(fill)}" stroke-width=".35" transform="rotate(${f2(a+90+rng.range(-25,25))} ${f2(x)} ${f2(y)})"/>`}return s}
  const n=rng.int(9,13);
  for(let i=0;i<n;i++){const u=i/(n-1),t=.5+.5*u,p=qpt(b0,c0,t0,t),a=qtan(b0,c0,t0,t),pr=(a+90)*D2R,side=i%2?1:-1,z=sz*(1-.6*u)*.42;
    const x=p.x+Math.cos(pr)*side*z*.5,y=p.y+Math.sin(pr)*side*z*.5;
    if(u>.78){const fill=mix(col.hex,G.fern,.3);s+=P(petalD(z*1.6,z*.55,'point'),fill,line(fill),.4,'bud',`translate(${f2(x)} ${f2(y)}) rotate(${f2(clampUp(a+90+side*18))})`)}
    else{const rot=rng.range(0,72);let g='';for(let k=0;k<5;k++){const fill=mix(col.hex,'#FFFFFF',rng.range(0,.15)+u*.18);g+=P(petalD(z,z*.62,'round'),fill,line(fill),.4,'petal',`rotate(${f2(rot+k*72)})`)}
      g+=CIR(0,0,z*.22,mix(deepOf(col),INK,.3),'none',0,'centre');s+=`<g transform="translate(${f2(x)} ${f2(y)})">${g}</g>`}}
  return s}
function filler(x,y,R,col,rng,kind,dir){let s='';const dot=col?mix(col.hex,'#FFFFFF',.35):'#FFFFFF',st=col?line(dot):'#AEB8CC';
  if(kind==='yarrow'){const top={x,y:y-R*.25};for(let i=0;i<8;i++){const a=(-160+i*20+rng.range(-6,6))*D2R;s+=P(d`M${x} ${y+R*.2}L${top.x+Math.cos(a)*R*.7} ${top.y+Math.sin(a)*R*.35}`,'none',G.fern,.45,'stem')}
    for(let i=0;i<34;i++){const a=rng.range(Math.PI,2*Math.PI),r=Math.sqrt(rng.r())*R;s+=CIR(top.x+Math.cos(a)*r,top.y+Math.sin(a)*r*.45,R*.065,mix(dot,'#FFFFFF',rng.range(0,.2)),st,.3,'petal')}return s}
  const nb=rng.int(3,4);for(let b=0;b<nb;b++){const a=(dir-90+rng.range(-55,55))*D2R,L=R*rng.range(.6,1),ex=x+Math.cos(a)*L,ey=y+Math.sin(a)*L;
    s+=P(d`M${x} ${y}L${ex} ${ey}`,'none',G.fern,.45,'stem');
    for(let k=0;k<3;k++){const a2=a+rng.range(-.7,.7),L2=R*rng.range(.2,.38),cx=ex+Math.cos(a2)*L2,cy=ey+Math.sin(a2)*L2;s+=P(d`M${ex} ${ey}L${cx} ${cy}`,'none',G.fern,.35,'stem');
      for(let m=0;m<rng.int(3,5);m++)s+=CIR(cx+rng.range(-3,3),cy+rng.range(-3,3),rng.range(1.5,2.3),dot,st,.35,'petal')}}
  return s}
function accentHead(R,c,rng,kind){let s='';const dp=deepOf(c);
  if(kind==='berries'){const n=rng.int(3,5);for(let i=0;i<n;i++){const a=(-150+i*(120/(n-1||1)))*D2R,r=R*.55,x=Math.cos(a)*r,y=Math.sin(a)*r;
      s+=P(d`M0 ${R*.4}L${x} ${y}`,'none',G.stem,.45,'stem')+CIR(x,y,R*.3,mix(c.hex,'#FFFFFF',rng.range(0,.1)),line(c.hex),.5,'berry')+CIR(x-R*.1,y-R*.1,R*.07,'#FFFFFF','none',0,'shine')}return s}
  if(kind==='buds'){s+=P(petalD(R*1.4,R*.5,'point'),mix(c.hex,'#FFFFFF',.06),dp,.5,'bud');for(const a of[-28,28])s+=P(petalD(R*.75,R*.22,'point'),G.fern,G.stem,.4,'leaf',`rotate(${a})`);return s}
  for(let j=0;j<3;j++){const ox=(j-1)*R*.62,oy=j===1?-R*.45:0,rot=rng.range(0,72);let g='';
    for(let k=0;k<5;k++){const fill=mix(c.hex,'#FFFFFF',rng.range(0,.15));g+=P(petalD(R*.4,R*.3,'round'),fill,line(fill),.4,'petal',`rotate(${f2(rot+k*72)})`)}
    s+=`<g transform="translate(${f2(ox)} ${f2(oy)})">${g}${CIR(0,0,R*.1,'#F4D57E','none',0,'centre')}</g>`}return s}
function wisp(b0,c0,t0,R,col,rng){let s='';const n=rng.int(4,6),pet=col?col.hex:'#FFFFFF',ctr=col?mix(col.hex,INK,.35):'#F4D57E';
  const bloom=(x,y,r)=>{let g='';const rot=rng.range(0,72);for(let k=0;k<5;k++){const f=mix(pet,'#FFFFFF',rng.range(0,.15));g+=P(petalD(r,r*.7,'round'),f,line(f),.3,'petal',`rotate(${f2(rot+k*72)})`)}
    return`<g transform="translate(${f2(x)} ${f2(y)})">${g}${CIR(0,0,r*.28,ctr,'none',0,'centre')}</g>`};
  for(let i=0;i<n;i++){const t=.55+.42*i/(n-1),p=qpt(b0,c0,t0,t),a=qtan(b0,c0,t0,t),side=i%2?1:-1,ang=clampUp(a+90+side*rng.range(35,60))-90,L=R*rng.range(.6,1.1);
    const e={x:p.x+Math.cos(ang*D2R)*L,y:p.y+Math.sin(ang*D2R)*L};
    s+=P(d`M${p.x} ${p.y}L${e.x} ${e.y}`,'none',G.fern,.4,'stem')+bloom(e.x,e.y,R*rng.range(.2,.27))}
  return s+bloom(t0.x,t0.y,R*.26)}
function greenery(b0,c0,t0,rng,kind,cu=clampUp){ /* cu: how far leaves may turn from upright (drapes pass a looser one) */let s=P(d`M${b0.x} ${b0.y}Q${c0.x} ${c0.y} ${t0.x} ${t0.y}`,'none',G.stem,.9,'stem');
  if(kind==='fern'){const n=rng.int(11,15);for(let i=0;i<n;i++){const u=i/(n-1),t=.32+.66*u,p=qpt(b0,c0,t0,t),a=qtan(b0,c0,t0,t),L=26*(1-.75*u)+4;
      for(const sd of[-1,1])s+=P(petalD(L,L*.26,'point'),mix(G.fern,G.sage,rng.range(0,.4)),G.stem,.4,'leaf',`translate(${f2(p.x)} ${f2(p.y)}) rotate(${f2(cu(a+90+sd*58))})`)}
    return s+P(petalD(8,2.5,'point'),G.fern,G.stem,.4,'leaf',`translate(${f2(t0.x)} ${f2(t0.y)}) rotate(${f2(cu(qtan(b0,c0,t0,1)+90))})`)}
  if(kind==='eucalyptus'){const n=rng.int(7,10);for(let i=0;i<n;i++){const u=i/(n-1),t=.3+.7*u,p=qpt(b0,c0,t0,t),a=qtan(b0,c0,t0,t),pr=(a+90)*D2R,sd=i%2?1:-1,r=10*(1-.45*u);
      const x=p.x+Math.cos(pr)*sd*r*.9,y=p.y+Math.sin(pr)*sd*r*.9,fill=mix(G.sage,'#DCE3F2',rng.range(0,.3));
      s+=`<ellipse class="leaf" cx="${f2(x)}" cy="${f2(y)}" rx="${f2(r)}" ry="${f2(r*.86)}" fill="${fill}" stroke="${mix(G.stem,fill,.3)}" stroke-width=".45"/>`}return s}
  const n=rng.int(5,7);for(let i=0;i<n;i++){const u=i/(n-1),t=.35+.63*u,p=qpt(b0,c0,t0,t),a=qtan(b0,c0,t0,t),sd=i%2?1:-1,L=34-14*u;
    s+=P(petalD(L,L*.17,'point'),mix(G.sage,G.fern,rng.range(0,.5)),G.stem,.45,'leaf',`translate(${f2(p.x)} ${f2(p.y)}) rotate(${f2(cu(a+90+sd*34))})`)}return s}


export {
  sepals,
  centreFor,
  HEADS,
  TOPDOWN,
  spike,
  filler,
  accentHead,
  wisp,
  greenery,
}
