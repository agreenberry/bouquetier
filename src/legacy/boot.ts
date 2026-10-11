// @ts-nocheck
/* Literal port of legacy-index.html script. */
import { freshSeed, rngFrom } from '../lib/rng'
import { BLOOMS, HARMONIES, WHITE, mix, deepOf } from '../lib/colour'
import { generate, SHAPES, FLUSH, NAMES } from '../lib/generate'
export function boot() {
/* randomness: src/lib/rng.ts */

/* colour: src/lib/colour.ts */

/* geometry: src/lib/geometry.ts */

/* forms: src/lib/forms.ts */

/* generate: src/lib/generate.ts */

/* ---------- UI ---------- */
const state={seed:'',harmony:'any',key:'any',shape:'posy',flush:'full',animate:false};
try{const h=decodeURIComponent(location.hash.slice(1));if(/^[a-z0-9-]{1,40}$/i.test(h))state.seed=h}catch(e){}
if(!state.seed)state.seed='larkspur-417';
const reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
state.animate=!reduce;
function chips(id,opts,cur,sw){const el=document.getElementById(id);el.innerHTML=opts.map(([v,l,c])=>`<input type="radio" name="${id}" id="${id}-${v}" value="${v}"${v===cur?' checked':''}><label for="${id}-${v}">${c?`<span class="sw" style="background:${c}"></span>`:''}${l}</label>`).join('');
  el.addEventListener('change',e=>{state[id]=e.target.value;render(true)})}
chips('harmony',Object.entries(HARMONIES),state.harmony);
chips('key',[['any','Any'],...BLOOMS.map(b=>[b.id,b.name,b.hex])],state.key);
chips('shape',Object.entries(SHAPES).map(([k,v])=>[k,v.label]),state.shape);
chips('flush',Object.entries(FLUSH).map(([k,v])=>[k,v.label]),state.flush);
const $=id=>document.getElementById(id);
$('animate').checked=state.animate;$('animate').addEventListener('change',e=>{state.animate=e.target.checked});
$('seed').value=state.seed;
$('seed').addEventListener('change',e=>{const v=e.target.value.trim().replace(/[^a-z0-9-]/gi,'-').slice(0,40);if(v){state.seed=v;render(true)}});
$('again').addEventListener('click',()=>{state.seed=freshSeed();render(true)});
/* lightbox: click the bouquet to open it at window width; scroll, pinch or double-click to zoom, drag to move; click outside it or Esc to close */
const stageEl=$('stage');stageEl.tabIndex=0;stageEl.setAttribute('role','button');stageEl.setAttribute('aria-label','Open the bouquet at full width');
let lb=null;
function openLightbox(){if(lb)return;
  const box=document.createElement('div');box.className='lightbox';box.setAttribute('role','dialog');box.setAttribute('aria-label','Bouquet, zoomable');box.tabIndex=-1;
  const pan=document.createElement('div');pan.className='pan';pan.innerHTML=lastSvg;
  const hint=document.createElement('div');hint.className='hint';hint.textContent='Scroll or pinch to zoom · drag to move · Esc to close';
  box.append(pan,hint);document.body.append(box);document.body.style.overflow='hidden';
  const W=()=>innerWidth,baseH=()=>pan.offsetHeight;
  let s=1,tx=0,ty=0;pan.style.width=W()+'px';
  const minS=()=>Math.min(1,innerHeight/baseH());
  function clamp(){const w=W()*s,h=baseH()*s;
    tx=w<=innerWidth?(innerWidth-w)/2:Math.min(0,Math.max(innerWidth-w,tx));
    ty=h<=innerHeight?(innerHeight-h)/2:Math.min(0,Math.max(innerHeight-h,ty));
    pan.style.transform=`translate(${tx}px,${ty}px) scale(${s})`}
  function zoomAt(ns,cx,cy){ns=Math.max(minS(),Math.min(8,ns));tx=cx-(cx-tx)*ns/s;ty=cy-(cy-ty)*ns/s;s=ns;clamp()}
  ty=(innerHeight-baseH())/2;clamp();
  box.addEventListener('wheel',e=>{e.preventDefault();zoomAt(s*Math.exp(-e.deltaY*(e.ctrlKey?.01:.0018)),e.clientX,e.clientY)},{passive:false});
  pan.addEventListener('dblclick',e=>{zoomAt(s<1.8?s*2.5:1,e.clientX,e.clientY)});
  const pts=new Map();let moved=0,startDist=0,startS=1;
  box.addEventListener('pointerdown',e=>{pts.set(e.pointerId,{x:e.clientX,y:e.clientY});moved=0;box.setPointerCapture(e.pointerId);pan.classList.add('drag');
    if(pts.size===2){const[a,b]=[...pts.values()];startDist=Math.hypot(a.x-b.x,a.y-b.y);startS=s}});
  box.addEventListener('pointermove',e=>{const p=pts.get(e.pointerId);if(!p)return;
    if(pts.size===1){tx+=e.clientX-p.x;ty+=e.clientY-p.y;moved+=Math.abs(e.clientX-p.x)+Math.abs(e.clientY-p.y);p.x=e.clientX;p.y=e.clientY;clamp()}
    else{p.x=e.clientX;p.y=e.clientY;const[a,b]=[...pts.values()];moved+=10;zoomAt(startS*Math.hypot(a.x-b.x,a.y-b.y)/startDist,(a.x+b.x)/2,(a.y+b.y)/2)}});
  const up=e=>{const wasTap=pts.size===1&&moved<5;pts.delete(e.pointerId);pan.classList.remove('drag');
    if(wasTap&&!pan.contains(e.target))closeLightbox()};
  box.addEventListener('pointerup',up);box.addEventListener('pointercancel',e=>{pts.delete(e.pointerId);pan.classList.remove('drag')});
  const onResize=()=>{pan.style.width=W()+'px';clamp()};addEventListener('resize',onResize);
  lb={box,onResize};box.focus();requestAnimationFrame(()=>hint.classList.add('fade'))}
function closeLightbox(){if(!lb)return;removeEventListener('resize',lb.onResize);lb.box.remove();lb=null;document.body.style.overflow='';stageEl.focus()}
stageEl.addEventListener('click',openLightbox);
stageEl.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openLightbox()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeLightbox()});
let lastSvg='';
$('copy').addEventListener('click',()=>{const out=$('svgout');
  navigator.clipboard.writeText(lastSvg).then(()=>{$('copied').textContent='Copied. Paste it into Paper, Figma or a .svg file.';out.hidden=true})
  .catch(()=>{out.hidden=false;out.value=lastSvg;out.select();$('copied').textContent='Copy was blocked here; the markup is selected below.'})});

const swatch=c=>`<span class="sw" style="background:${c.hex}"></span>`;
function render(animate){
  const r=generate(state);lastSvg=r.svg;
  const st=$('stage');st.className=animate&&state.animate?'anim':'';st.innerHTML=r.svg;
  $('seed').value=state.seed;try{history.replaceState(null,'','#'+state.seed)}catch(e){}
  $('capName').textContent=state.seed.replace('-',' № ');
  $('capMeta').textContent=`${r.paths} separate paths · ${r.items.filter(i=>i.role!=='greenery').length} stems · ${r.items.filter(i=>i.role==='greenery').length} greens`;
  const S=r.S,f=r.forms,T=role=>Object.entries(r.tally(role)).map(([k,v])=>`${NAMES[k]} ×${v.n}${v.c.size?' in '+[...v.c].join(' & '):''}`).join('; ');
  const pct=k=>Math.round(r.shares[k]*100),misses=r.checks.filter(c=>!c.ok);
  $('recipe').innerHTML=`
    <div><p class="lbl">Recipe</p><h2>${HARMONIES[S.harmony]} on ${S.key.name}</h2></div>
    <div class="palette">
      <span>${swatch(S.key)}${S.key.name} <em>key</em></span>
      <span>${swatch(S.support)}${S.support.name} <em>support</em></span>
      <span>${swatch(S.accent)}${S.accent.name} <em>accent</em></span>
      <span>${swatch(WHITE)}White &amp; greens <em>neutral</em></span></div>
    ${S.note?`<p class="note">${S.note}</p>`:''}
    <ol class="steps">
      <li><span><b>Greenery</b> · ${T('greenery')} <span class="why">sets the outline</span></span></li>
      <li><span><b>Line</b> · ${T('line')} <span class="why">height and width</span></span></li>
      <li><span><b>Focal</b> · ${T('focal')} <span class="why">at the visual centre</span></span></li>
      <li><span><b>Secondary</b> · ${T('secondary')} <span class="why">ringing the focal</span></span></li>
      <li><span><b>Filler</b> · ${T('filler')} <span class="why">softens the gaps</span></span></li>
      <li><span><b>Fill</b> · ${T('fill')||'none needed'} <span class="why">tucked into what's left</span></span></li>
      <li><span><b>Accent</b> · ${T('accent')} <span class="why">the last tenth</span></span></li>
      ${T('wisp')?`<li><span><b>Sprays</b> · ${T('wisp')} <span class="why">reaching out around the edge</span></span></li>`:''}
      ${T('drape')?`<li><span><b>Drapes</b> · ${T('drape')} <span class="why">dipping over the binding</span></span></li>`:''}
    </ol>
    ${r.recolour?`<p class="note">The accent came in under 6%, so the outermost secondary bloom was recoloured in ${S.accent.name}.</p>`:''}
    ${misses.length?`<p class="note miss">This posy misses ${misses.length===1?'one rule':misses.length+' rules'}: ${misses.map(c=>c.t.toLowerCase()).join('; ')}. Details in the method below.</p>`:''}`;
  // colour balance gets its own section under the bouquet
  const segs=[['Key',S.key.hex,pct('key')],['Support',S.support.hex,pct('support')],['Accent',S.accent.hex,pct('accent')],['Neutral','var(--rule)',pct('neutral')]];
  $('balance').innerHTML=`<p class="lbl">Colour balance by bloom area · aim 60 · 30 · 10</p>
    <div class="bar" role="img" aria-label="${segs.map(s=>s[0]+' '+s[2]+'%').join(', ')}">${segs.map(s=>`<i style="width:${s[2]}%;background:${s[1]}"></i>`).join('')}</div>
    <div class="barlegend">${segs.map(s=>`<span><span class="sw" style="background:${s[1]}"></span>${s[0]} ${s[2]}%</span>`).join('')}</div>`;
  // each rule's result for this posy sits quietly inside its note in the method
  const KEY=t=>t.startsWith('Odd')?'odd':t.startsWith('No banned')?'pairs':t.startsWith('Largest')?'size':t.startsWith('Line')?'order':t.startsWith('Accent')?'ratio':t.startsWith('Focal')||t.startsWith('Main')?'focal':t.startsWith('Left')||t.startsWith('Balanced')?'balance':t.startsWith('Pointing')?'sky':null;
  document.querySelectorAll('.method .live').forEach(el=>{el.innerHTML=''});
  r.checks.forEach(c=>{const li=document.querySelector(`.method li[data-rule="${KEY(c.t)}"] .live`);if(!li)return;
    li.innerHTML+=`<span class="${c.ok?'ok':'no'}" title="${c.t}"><span aria-label="${c.ok?'passes':'misses'} on this posy">${c.ok?'✓':'✗'}</span> ${c.v}</span>`});
  const rr=rngFrom(state.seed+'/sisters');
  $('thumbs').innerHTML=Array.from({length:6},()=>freshSeed(rr.r)).map(s=>{const g=generate({...state,seed:s});return`<button class="thumb" data-seed="${s}" aria-label="Use bouquet ${s}">${g.svg}<span>${s}</span></button>`}).join('');
}
$('thumbs').addEventListener('click',e=>{const b=e.target.closest('.thumb');if(b){state.seed=b.dataset.seed;render(true);$('stage').scrollIntoView({behavior:reduce?'auto':'smooth',block:'nearest'})}});
render(false);
}
