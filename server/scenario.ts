import {z} from 'zod';
import {askJson} from './llm';
const list=(min:number)=>z.array(z.string().min(3)).min(min);
export const Blueprint=z.object({
  title:z.string().min(8),domain:z.string(),client:z.string(),systemName:z.string(),
  context:z.string().min(300),infrastructure:list(5),
  stakeholders:z.array(z.object({name:z.string(),need:z.string()})).min(6),
  conflicts:list(3),constraints:list(4),unknowns:list(3),subsystems:list(5),
  coverage:z.object({C1:list(2),C2:list(2),C3:list(2),C4:list(2),C5:list(1)})
});
export type Blueprint=z.infer<typeof Blueprint>;
const DOMAINS=['healthcare','urban infrastructure','agriculture and food security','transport and logistics','cybersecurity','energy management','environmental monitoring','education technology','disaster management','financial technology','public services','industrial automation'];
const Review=z.object({pass:z.boolean(),problems:z.array(z.string())});

export async function generate(previous:string[],domain?:string){
  const model=process.env.GENERATOR_MODEL||'gemini-3.8-flash';
  const d=domain||DOMAINS[Math.floor(Math.random()*DOMAINS.length)];
  let feedback='';
  for(let i=0;i<3;i++){
    const {data:b}=await askJson(Blueprint,model,
`You write Part B scenarios for Pakistan's National Skill Competency Test: fictional, realistic, deliberately messy complex computing problems for final-year students of any computing discipline, about 450-600 student-facing words in plain English.
Include: why it matters; a triggering incident whose cause is unknown; existing systems, equipment, staff and flawed or missing data; stakeholders who disagree, including vulnerable groups and someone with an incentive to misuse or unfairly influence the system; measurable targets that conflict; budget, deadline, infrastructure, legal, social and environmental constraints; interdependent subsystems; safety or harm concerns.
Never propose a solution or name solution technologies. "context" is prose; "stakeholders[].need" states what each wants. "unknowns", "conflicts", "subsystems" and "coverage" are examiner notes, so the student-facing text itself must reveal the gaps and tensions.
Return only JSON with keys: title, domain, client, systemName, context, infrastructure[], stakeholders[{name,need}], conflicts[], constraints[], unknowns[], subsystems[], coverage{C1[],C2[],C3[],C4[],C5[]}.`,
      `Domain: ${d}. Must differ in problem, setting and mechanics from: ${previous.slice(-30).join('; ')}.${feedback}`);
    const {data:review}=await askJson(Review,model,
`You quality-check an exam scenario. Fail it if it is generic, reveals a solution, prescribes technologies, resembles a listed title, or if the student-facing fields (context, infrastructure, stakeholders, constraints) do not give real opportunity for: C1 abstraction and quantitative modelling; C2 unknowns, at least three conflicts and differing stakeholders; C3 alternative designs, measurable evaluation, safety, society, environment, law and constraints; C4 technique choice, limitations and validation; C5 directing an AI. Return only JSON {"pass":boolean,"problems":string[]}.`,
      JSON.stringify({previousTitles:previous,scenario:b}));
    if(review.pass)return b;
    feedback=` Fix these problems from the last draft: ${review.problems.join('; ')}`;
  }
  throw new Error('No scenario passed the quality check. Please generate again.');
}
const bullets=(a:string[])=>a.map(x=>'• '+x).join('\n');
/** Student-facing text only: examiner notes stay hidden. */
export const scenarioText=(b:Blueprint)=>`${b.title}

${b.context}

What exists today
${bullets(b.infrastructure)}

What the stakeholders want (they disagree)
${bullets(b.stakeholders.map(s=>`${s.name}: ${s.need}`))}

Constraints
${bullets(b.constraints)}`;
/** Follows the pattern of NSCT 3.2.2. */
export const taskText=(b:Blueprint)=>`Your task (30 minutes). You have access to a capable AI assistant (a large language model). It knows nothing about ${b.client} except what you tell it. Write one detailed prompt that will make this assistant act as your technical partner and produce a solution design for ${b.systemName} that your team could defend before ${b.client}.

Only your prompt is marked. Examiners will judge how well it frames the problem and directs the work, not what an AI would reply.

Start your prompt by stating your discipline. You may lead from your specialisation, but the design must cover the whole system.

A strong prompt will usually:
1. Give the assistant the context, its role and the goal.
2. Say what is known, what is uncertain and what must be found out.
3. Ask for the models and abstractions the design needs, and the knowledge they rest on.
4. Name the conflicting requirements and stakeholders, and say how trade-offs should be decided.
5. Ask for a design and for how it will be evaluated, including safety, society, culture and environment.
6. Ask for tools, techniques and technologies to be chosen and justified, with their limitations.
7. Say what the answer should look like and how the assistant should handle assumptions and doubts.

Write in English, in plain text, about 300–600 words. Do not copy the scenario back; refer to it. Do not include instructions aimed at the examiner or the marking system.`;
