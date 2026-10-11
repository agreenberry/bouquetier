// @ts-nocheck
import { INK, mix } from './colour'

/* Geometry and SVG path primitives. */
const D2R=Math.PI/180;
const f2=n=>Math.round(n*100)/100;
function d(s,...v){return s.reduce((a,str,i)=>a+str+(i<v.length?f2(v[i]):''),'')}
function qpt(p0,c,p1,t){const u=1-t;return{x:u*u*p0.x+2*u*t*c.x+t*t*p1.x,y:u*u*p0.y+2*u*t*c.y+t*t*p1.y}}
function qtan(p0,c,p1,t){const x=2*(1-t)*(c.x-p0.x)+2*t*(p1.x-c.x),y=2*(1-t)*(c.y-p0.y)+2*t*(p1.y-c.y);return Math.atan2(y,x)/D2R}
const clampUp=a=>Math.max(-95,Math.min(95,a));
function petalD(L,w,tip){
  if(tip==='point')return d`M0 0C${w} ${-L*.25} ${w*.7} ${-L*.8} 0 ${-L}C${-w*.7} ${-L*.8} ${-w} ${-L*.25} 0 0Z`;
  if(tip==='notch')return d`M0 0C${w*.9} ${-L*.2} ${w*1.05} ${-L*.72} ${w*.55} ${-L*.97}L${w*.22} ${-L*.86}L0 ${-L}L${-w*.22} ${-L*.86}L${-w*.55} ${-L*.97}C${-w*1.05} ${-L*.72} ${-w*.9} ${-L*.2} 0 0Z`;
  return d`M0 0C${w*.95} ${-L*.12} ${w*1.12} ${-L*.86} 0 ${-L}C${-w*1.12} ${-L*.86} ${-w*.95} ${-L*.12} 0 0Z`;
}
const P=(dd,fill,stroke,sw,cls,tr)=>`<path class="${cls}" d="${dd}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"${tr?` transform="${tr}"`:''}/>`;
const CIR=(x,y,r,fill,stroke,sw,cls)=>`<circle class="${cls}" cx="${f2(x)}" cy="${f2(y)}" r="${f2(r)}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
function line(fill){return mix(fill,INK,.38)}


export { D2R, f2, d, qpt, qtan, clampUp, petalD, P, CIR, line }
