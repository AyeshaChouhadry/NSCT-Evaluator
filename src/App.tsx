import {useEffect,useState} from 'react';
import type {evaluate} from '../server/judge';
type Problem={id:string;title:string;scenario:string;task:string};
type Report=Awaited<ReturnType<typeof evaluate>>;
type Page='home'|'problem'|'write'|'wait'|'report';
async function api<T>(url:string,body?:unknown):Promise<T>{
  const r=await fetch('/api'+url,body===undefined?undefined:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const d=await r.json().catch(()=>({error:'Server unreachable.'}));
  if(!r.ok||d.error)throw new Error(d.error); return d;
}
const Text=({p}:{p:Problem})=><>
  <article className="whitespace-pre-wrap rounded-lg border bg-white p-5 leading-relaxed">{p.scenario}</article>
  <article className="whitespace-pre-wrap rounded-lg border-l-4 border-teal-800 bg-teal-50 p-5">{p.task}</article></>;
function markdown(p:Problem,r:Report,prompt:string){
  return [`# NSCT Part B report: ${p.title}`,`${r.date}\n\n**${r.total}/100, ${r.band}** (${r.status})`,
  [...r.review,...r.notes].map(x=>'- '+x).join('\n'),
  ...r.criteria.map(c=>`## ${c.id}: ${c.marks}/${c.weight}, level ${c.level}\n${c.feedback}\n\n`+c.indicators.map(i=>`- ${i.id} ${i.runs.map(v=>v?'PRESENT':'ABSENT').join(' / ')} ${i.evidence?`"${i.evidence}"`:''}`).join('\n')+`\n\nImprove: ${c.improvements.join(' ')}`),
  `## Graduate Attributes\n${Object.entries(r.ga_attained).map(([k,v])=>`- ${k}: ${v?'attained':'not attained'}`).join('\n')}`,
  `## Scenario\n${p.scenario}`,`## Submitted prompt\n${prompt}`].join('\n\n');
}
export default function App(){
  const [page,setPage]=useState<Page>('home'),[demo,setDemo]=useState(false),[formal,setFormal]=useState(true);
  const [p,setP]=useState<Problem>(),[report,setReport]=useState<Report>();
  const [prompt,setPrompt]=useState(''),[discipline,setDiscipline]=useState('Computer Science');
  const [domain,setDomain]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[left,setLeft]=useState(1800);
  useEffect(()=>{api<{demo:boolean}>('/status').then(s=>setDemo(s.demo)).catch(e=>setError(e.message));},[]);
  useEffect(()=>{if(page!=='write')return;const t=setInterval(()=>setLeft(v=>Math.max(0,v-1)),1000);return()=>clearInterval(t);},[page]);
  const run=async(f:()=>Promise<void>)=>{setBusy(true);setError('');try{await f();}catch(e){setError((e as Error).message);}setBusy(false);};
  const gen=()=>run(async()=>{setP(await api<Problem>('/scenario',{domain:domain||undefined}));setReport(undefined);setPrompt('');});
  const start=()=>run(async()=>{await api(`/session/${p!.id}/start`,{formal});setLeft(1800);setPage('write');});
  const submit=()=>run(async()=>{setPage('wait');try{setReport(await api<Report>(`/session/${p!.id}/evaluate`,{prompt,discipline}));setPage('report');}catch(e){setPage('write');throw e;}});
  const open=(f:boolean)=>{setFormal(f);setP(undefined);setPage('problem');};
  const words=prompt.trim()?prompt.trim().split(/\s+/).length:0;
  return <main className="mx-auto max-w-3xl space-y-5 p-5">
    <header className="border-b-2 border-teal-800 pb-2 text-lg font-bold">NSCT AI Prompt Evaluator</header>
    {demo&&<p className="rounded bg-amber-200 p-3"><b>Demonstration mode.</b> No API key is configured. The official sample is shown and no marks are produced.</p>}
    {error&&<p role="alert" className="rounded bg-red-100 p-3 text-red-900">{error}</p>}
    {page==='home'&&<>
      <h2>Practise the Part B prompt-writing task</h2>
      <p>You get one messy, realistic computing problem and 30 minutes to write one prompt directing an AI assistant to design a solution. Your prompt is marked out of 100 on five criteria, not the AI’s answer. Aim for 300–600 words.</p>
      <ol className="list-decimal pl-6"><li>Generate a problem. You can replace it until you start.</li><li>Start. The problem is then locked.</li><li>Submit your prompt and read the evidence-based report.</li></ol>
      <div className="flex gap-3"><button onClick={()=>open(true)}>Start assessment</button><button onClick={()=>open(false)}>Practise</button></div></>}
    {page==='problem'&&<><h2>{p?.title??(formal?'Get your problem':'Practice area')}</h2>
      <div className="flex flex-wrap gap-3">
        <input className="rounded-md border bg-white px-3" placeholder="Domain (optional)" aria-label="Domain" value={domain} onChange={e=>setDomain(e.target.value)}/>
        <button disabled={busy} onClick={gen}>{busy?'Generating and checking…':'Generate new problem'}</button></div>
      {p&&<><Text p={p}/><button disabled={busy} onClick={start}>{formal?'Lock problem and begin':'Begin practice'}</button></>}</>}
    {page==='write'&&p&&<><h2>{p.title}</h2><Text p={p}/>
      <label className="block">Your discipline <input className="rounded-md border bg-white p-2" value={discipline} onChange={e=>setDiscipline(e.target.value)}/></label>
      <textarea aria-label="Your prompt" className="h-96 w-full rounded-lg border bg-white p-4" value={prompt} onChange={e=>setPrompt(e.target.value)}/>
      <p>{words} words. {left?`${Math.floor(left/60)}:${String(left%60).padStart(2,'0')} left`:'Time is up; submit now.'}</p>
      <button disabled={busy||demo} onClick={submit}>Submit for evaluation</button></>}
    {page==='wait'&&<div role="status" className="space-y-3 py-16 text-center"><div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-teal-800 border-t-transparent"/>
      <p>Two evaluation runs are in progress. Scores are then checked in code. This can take a few minutes.</p></div>}
    {page==='report'&&p&&report&&<>
      <h2>{report.total} / 100: {report.band}</h2><p>{report.status}. This is not a final academic judgment.</p>
      {[...report.review,...report.notes].map(x=><p key={x} className="rounded bg-amber-100 p-2">{x}</p>)}
      <p className="flex flex-wrap gap-2">{Object.entries(report.ga_attained).map(([k,v])=><span key={k} className={`rounded px-3 py-1 ${v?'bg-teal-100':'bg-slate-200'}`}>{k} {v?'attained':'not attained'}</span>)}</p>
      {report.criteria.map(c=><section key={c.id} className="rounded-lg border bg-white p-4">
        <h3 className="font-bold">{c.id} (weight {c.weight}): {c.marks} marks, level {c.level}{c.disagreement?', uncertain':''}</h3>
        <p>{c.feedback}</p>{c.errors.map(e=><p key={e} className="text-red-800">Technical error: {e}</p>)}
        <ul className="my-2 space-y-2 text-sm">{c.indicators.map(i=><li key={i.id}><b>{i.id} {i.runs.length&&i.runs.every(Boolean)?'PRESENT':i.runs.some(Boolean)?'SPLIT':'ABSENT'}</b> {i.text}
          {i.evidence&&<q className="block text-teal-900">{i.evidence}</q>}{i.rejected&&<span className="block text-amber-800">A quote was rejected: not found in your text or too long.</span>}</li>)}</ul>
        <p className="text-sm"><b>To improve:</b> {c.improvements.join(' ')}</p></section>)}
      <div className="flex flex-wrap gap-3">
        <button onClick={()=>navigator.clipboard.writeText(markdown(p,report,prompt)).catch(()=>setError('Copy failed; use Download.'))}>Copy report</button>
        <button onClick={()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([markdown(p,report,prompt)]));a.download='nsct-report.md';a.click();}}>Download report</button>
        <button onClick={()=>open(false)}>Practise another</button></div></>}
  </main>;
}
