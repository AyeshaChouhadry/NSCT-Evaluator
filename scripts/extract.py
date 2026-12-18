"""Copy the official texts verbatim from the NSCT PDF into data/official.json."""
import json,re,subprocess,sys
t=subprocess.check_output(['pdftotext',sys.argv[1],'-'],text=True)
t=re.sub(r'\n\s*Page \d+\s*\n','\n',t).replace('\f','')
def cut(a,b):
    i=re.search(a,t).start(); j=re.search(b,t[i+5:]).start()+i+5
    return t[i:j].strip()
rubric=cut(r'3\.2\.4\.?\s+ANALYTIC',r'3\.2\.5\.?\s+LLM')
ind={m[1]:' '.join(m[2].split()) for m in re.finditer(r'(C\d\.[a-g])\s+(.*?)(?=\n\s*C\d\.[a-g]\s|\n\s*C\d\.\s|LEVEL RULES)',rubric,re.S)}
assert len(ind)==29,len(ind)
rubric=rubric.replace('longterm','long-term'); ind['C3.g']=ind['C3.g'].replace('longterm','long-term')
body=lambda s:s.split('\n',1)[1].replace('Print this directly under the scenario.','').strip()
json.dump({'rubric':rubric,'indicators':ind,
 'scenario':body(cut(r'3\.2\.1\.?\s+SCENARIO',r'3\.2\.2\.?\s+TASK')),
 'task':body(cut(r'3\.2\.2\.?\s+TASK',r'3\.2\.3\.?\s+COVERAGE')),
 'weak':cut(r'You are an expert software',r'Why it is weak'),
 'strong':cut(r'I am a Computer Engineering\s',r'Why it is strong')},
 open('data/official.json','w'),indent=1,ensure_ascii=False)
