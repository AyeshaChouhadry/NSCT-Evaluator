import express from 'express';
import {z} from 'zod';
import {randomUUID} from 'node:crypto';
import {existsSync} from 'node:fs';
import official from '../data/official.json';
import {live} from './llm';
import {generate,scenarioText,taskText} from './scenario';
import {evaluate} from './judge';
type Session={scenario:string;task:string;started:boolean;busy?:boolean;formal?:boolean;report?:unknown};
const sessions=new Map<string,Session>(), titles:string[]=['Sailaab Alert flood early warning'];
const app=express(); app.use(express.json({limit:'100kb'}));
const hits=new Map<string,number[]>();
app.use('/api',(req,res,next)=>{ // rate limit to protect API spend
  if(req.method!=='POST')return next();
  const now=Date.now(), a=(hits.get(req.ip!)??[]).filter(t=>now-t<60_000);
  if(a.length>=10)return void res.status(429).json({error:'Too many requests. Wait a minute.'});
  hits.set(req.ip!,[...a,now]); next();
});
const wrap=(f:(req:express.Request,res:express.Response)=>Promise<unknown>)=>(req:express.Request,res:express.Response)=>
  void f(req,res).catch(e=>{console.error(e.message);res.status(e instanceof z.ZodError?400:502).json({error:e instanceof z.ZodError?'Invalid request.':e.status?'The AI service failed or is unavailable. Your text is kept; try again.':e.message});});
const find=(id:string,res:express.Response)=>{const s=sessions.get(id);if(!s)res.status(404).json({error:'Session not found. Generate a new problem.'});return s;};
app.get('/api/status',(_q,res)=>void res.json({demo:!live()}));
app.post('/api/scenario',wrap(async(req,res)=>{
  const {domain}=z.object({domain:z.string().max(60).optional()}).parse(req.body);
  let title='Demo: the official Sailaab Alert sample', s:Session={scenario:official.scenario,task:official.task,started:false};
  if(live()){const b=await generate(titles,domain);titles.push(b.title);title=b.title;s={scenario:scenarioText(b),task:taskText(b),started:false};}
  const id=randomUUID(); sessions.set(id,s);
  res.json({id,title,scenario:s.scenario,task:s.task});
}));
app.post('/api/session/:id/start',(req,res)=>{
  const s=find(req.params.id,res); if(!s)return;
  if(!s.started){s.started=true;s.formal=req.body?.formal!==false;} res.json({ok:true});
});
app.post('/api/session/:id/evaluate',wrap(async(req,res)=>{
  const s=find(String(req.params.id),res); if(!s)return;
  const b=z.object({prompt:z.string().max(20000),discipline:z.string().max(80)}).parse(req.body);
  if(!live())return res.status(503).json({error:'Demo mode: no API key is configured, so no marks are produced.'});
  if(!s.started)return res.status(409).json({error:'Start the assessment first.'});
  if(s.report)return res.json(s.report);
  if(s.busy)return res.status(409).json({error:'Evaluation is already running.'});
  s.busy=true;
  try{s.report=await evaluate({...b,scenario:s.scenario,task:s.task,formal:s.formal!});res.json(s.report);}
  finally{s.busy=false;}
}));
if(existsSync('dist'))app.use(express.static('dist'));
app.listen(Number(process.env.PORT)||3001,()=>console.log(`NSCT evaluator on :${process.env.PORT||3001}${live()?'':' (DEMO MODE)'}`));
