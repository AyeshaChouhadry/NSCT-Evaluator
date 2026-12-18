export const WEIGHTS={C1:20,C2:25,C3:25,C4:20,C5:10} as const;
export type Cid=keyof typeof WEIGHTS;
export const IDS=Object.keys(WEIGHTS) as Cid[];
export const COUNT:Record<Cid,number>={C1:5,C2:6,C3:7,C4:6,C5:5};
/** Official level rules (3.2.4). `has` holds present indicator letters. */
export function level(c:Cid,has:Set<string>,o:{error?:boolean;generic?:boolean}={}):number{
  const h=(x:string)=>has.has(x);
  const min={C1:[0,1,2,3,4],C2:[0,1,2,4,5],C3:[0,1,2,4,6],C4:[0,1,2,4,5],C5:[0,1,3,4,5]}[c];
  let l=4; while(has.size<min[l])l--;
  const ok=(x:number)=>
    c==='C1'?(x===4?h('b')&&h('c'):x===3?h('b'):true):
    c==='C2'?(x===4?h('b')&&h('c'):x===3?h('b')||h('c'):true):
    c==='C3'?(x===4?h('c')&&h('d')&&h('e'):x===3?h('c')&&(h('d')||h('e')):true):
    c==='C4'?(x>=3?h('c'):true):true;
  while(!ok(l))l--; // missing required indicator: next level down
  if(l===0&&o.generic&&(c==='C1'||c==='C4'))l=1; // "generic only" / "tool names only"
  return o.error?Math.min(l,3):l;
}
export const band=(t:number)=>t>=80?'Distinguished':t>=65?'Proficient':t>=50?'Competent':'Not yet competent';
export const nearBoundary=(t:number)=>[50,65,80].some(b=>Math.abs(t-b)<=3);
const norm=(s:string)=>s.toLowerCase().replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/\s+/g,' ').trim();
export function validQuote(q:string,prompt:string){
  const n=norm(q); return !!n&&n.split(' ').length<=25&&norm(prompt).includes(n);
}
/** % of the student's words inside an 8-word run copied from the scenario. */
export function copiedShare(prompt:string,source:string){
  const w=(s:string)=>s.toLowerCase().match(/[\p{L}\p{N}]+/gu)??[];
  const p=w(prompt), src=' '+w(source).join(' ')+' ', hit=new Set<number>();
  for(let i=0;i+8<=p.length;i++) if(src.includes(' '+p.slice(i,i+8).join(' ')+' ')) for(let k=i;k<i+8;k++)hit.add(k);
  return p.length?Math.round(100*hit.size/p.length):0;
}
