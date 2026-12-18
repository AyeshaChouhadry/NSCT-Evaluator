// Real API calls (costs money): the official anchors, then five domains.
import {generate,scenarioText,taskText} from '../server/scenario';
import {evaluate} from '../server/judge';
import official from '../data/official.json';
const seen=['Sailaab Alert flood early warning'];
const show=async(name:string,scenario:string,task:string,prompt:string)=>{
  const r=await evaluate({scenario,task,prompt,discipline:'CS',formal:false});
  console.log(name,r.total,r.band,r.criteria.map(c=>c.level).join(' '),r.review);
};
await show('weak anchor (expect about 15)',official.scenario,official.task,official.weak);
await show('strong anchor (expect about 100)',official.scenario,official.task,official.strong);
for(const d of ['healthcare','urban infrastructure','agricultural technology','energy management','cybersecurity']){
  const b=await generate(seen,d);seen.push(b.title);
  console.log('\n'+scenarioText(b));
  await show(`${d}: name-dropping`,scenarioText(b),taskText(b),'Use AI, blockchain and IoT to build the best app.');
}
