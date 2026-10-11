// @ts-nocheck
/* Shape envelopes, flush recipes, and display names. */
import { D2R } from './geometry'

/* ---------- arrangement ---------- */
const B={x:320,y:612};
// A round posy is a dome sitting on its stems: a circle of radius R centred D above the ribbon.
// Rays from the ribbon enter the dome at `near` and leave it at `far`; flowers are placed between the two.
function dome(D,R){const cut=t=>{const s=D*Math.sin(Math.abs(t)*D2R),c=D*Math.cos(t*D2R);return s>=R?[c,c]:[c-Math.sqrt(R*R-s*s),c+Math.sqrt(R*R-s*s)]};
  return{near:t=>cut(t)[0],env:t=>cut(t)[1]}}
const SHAPES={
  posy:{label:'Round posy',a:[-54,54],...dome(235,200),focal:{t:0,f:.45},greenReach:[.92,1.12]},
  hogarth:{label:'Asymmetric',a:[-32,72],env:t=>t<0?330+130*(-t/32):330-80*(t/72),focal:{t:9,f:.52}},
  // tall spray: a narrow column. Everything sits within 17° of upright, starts 80px above the ribbon and runs
  // up to 545px, so flowers spread up the height rather than out to the sides. The focal group is stood up too:
  // each offset from the main bloom is turned toward vertical (narrow: sideways ×0.6, upright ×1.35, same distance).
  spray:{label:'Tall spray',a:[-17,17],near:()=>80,env:t=>545-6*Math.abs(t),focal:{t:0,f:.34},stand:{x:.6,y:1.35},greenReach:[.8,1.05]}};
const FLUSH={
  sprig:{label:'Sprig',focal:[1],sec:[[3]],line:1,filler:1,accent:3,green:3,scale:.78,reach:.55}, // reach: a small, tight posy, not a full-size outline with a few flowers in it
  light:{label:'Light',focal:[1],sec:[[3]],line:3,filler:3,accent:3,green:5,scale:.9},
  full:{label:'Full',focal:[2],sec:[[3,3],[5]],line:3,filler:7,accent:7,green:9,scale:1,wisps:7,drapes:2},
  heavy:{label:'Heavy',focal:[4],wisps:7,drapes:2,sec:[[5,3],[3,5]],line:5,filler:7,accent:7,green:9,scale:1.05,bloom:.86}};
const MAIN_K=.94; // main blooms (focal + secondary) may overlap by at most ~6% of their combined radii
const NAMES={peony:'Peony',ranunculus:'Ranunculus',anemone:'Anemone',cosmos:'Cosmos',daisy:'Daisy',tulip:'Tulip',larkspur:'Larkspur spire',veronica:'Veronica spire',
  breath:"Baby's breath",yarrow:'Yarrow',berries:'Berries',buds:'Buds',forgetme:'Forget-me-nots',tiny:'tiny blooms',sprays:'Flower sprays',leaves:'leaf sprigs',fern:'Fern',eucalyptus:'Eucalyptus',willow:'Willow'};


export { B, SHAPES, FLUSH, NAMES, MAIN_K, dome }
