/* Goal-first exploration. Matching is deterministic and explainable, not an AI prediction. */
const stateNames={AL:'Alabama',AK:'Alaska',AZ:'Arizona',AR:'Arkansas',CA:'California',CO:'Colorado',CT:'Connecticut',DE:'Delaware',DC:'District of Columbia',FL:'Florida',GA:'Georgia',HI:'Hawaii',ID:'Idaho',IL:'Illinois',IN:'Indiana',IA:'Iowa',KS:'Kansas',KY:'Kentucky',LA:'Louisiana',ME:'Maine',MD:'Maryland',MA:'Massachusetts',MI:'Michigan',MN:'Minnesota',MS:'Mississippi',MO:'Missouri',MT:'Montana',NE:'Nebraska',NV:'Nevada',NH:'New Hampshire',NJ:'New Jersey',NM:'New Mexico',NY:'New York',NC:'North Carolina',ND:'North Dakota',OH:'Ohio',OK:'Oklahoma',OR:'Oregon',PA:'Pennsylvania',RI:'Rhode Island',SC:'South Carolina',SD:'South Dakota',TN:'Tennessee',TX:'Texas',UT:'Utah',VT:'Vermont',VA:'Virginia',WA:'Washington',WV:'West Virginia',WI:'Wisconsin',WY:'Wyoming',PR:'Puerto Rico'};
const goalAliases=[
 [/\b(registered nurse|nurse|nursing|rn|bsn)\b/i,'5138','3'],
 [/\b(lpn|practical nursing|vocational nursing)\b/i,'5139','1'],
 [/\b(software engineer|software developer|computer science|coding|programmer|developer|software engineering)\b/i,'1107','3'],
 [/\b(cybersecurity|cyber security|information security)\b/i,'1110','3'],
 [/\b(data science|data scientist|data analytics)\b/i,'3070','3'],
 [/\b(graphic design|ux design|user experience|product design|visual design|web design|designer|design)\b/i,'5004','3'],
 [/\b(mechanical engineer|mechanical engineering)\b/i,'1419','3'],
 [/\b(civil engineer|civil engineering)\b/i,'1408','3'],
 [/\b(electrical engineer|electrical engineering)\b/i,'1410','3'],
 [/\b(teacher|teaching|elementary education|educator)\b/i,'1312','3'],
 [/\b(accountant|accounting|cpa)\b/i,'5203','3'],
 [/\b(finance|financial analyst|banking)\b/i,'5208','3'],
 [/\b(business|mba|management|entrepreneur)\b/i,'5202','3'],
 [/\b(psychology|psychologist|psychological)\b/i,'4201','3'],
 [/\b(social work|social worker)\b/i,'4407','3'],
 [/\b(public health)\b/i,'5122','3'],
 [/\b(lawyer|attorney|law school|juris doctor)\b/i,'2201','7'],
 [/\b(doctor|physician|medical school|medicine)\b/i,'5112','7'],
 [/\b(architect|architecture)\b/i,'0402','3'],
 [/\b(biology|biologist|pre-med)\b/i,'2601','3']
];
let goalState={query:'',cip:'',credential:'3',state:'',resident:false,priority:'balanced',budget:'',horizon:'auto',city:''},goalCandidates=[],goalPicks=[],goalRunId=0;
const stopWords=new Set('i want to become be get study studying work in as a an the degree major of for with and my at near looking into school college university best good choose find career field earnings low high affordable'.split(' '));
function fieldMatches(query){
 if(!programData||!query.trim())return[];
 const q=query.toLowerCase().trim(),tokens=q.split(/[^a-z0-9]+/).filter(t=>t.length>2&&!stopWords.has(t)),results=[];
 for(const [cip,name] of Object.entries(programData.names)){
   let l=name.toLowerCase(),words=l.split(/[^a-z0-9]+/),exact=l===q,includes=l.includes(q)&&q.length>=3,overlap=tokens.filter(t=>words.some(w=>w===t||(t.length>=5&&w.startsWith(t)))).length;
   const score=exact?100:includes?50+q.length/100:overlap?10*overlap+overlap/Math.max(1,words.length)-words.length/100:0;
   if(score>0)results.push({cip,name,score})
 }
 return results.sort((a,b)=>b.score-a.score||a.name.localeCompare(b.name)).slice(0,7)
}
function parseGoal(query){
 let q=query.trim(), state='',city='',resident=/\b(in.state|resident|local resident)\b/i.test(q);
 // Match explicit state names following a location cue; multiword states take precedence.
 for(const [code,name] of Object.entries(stateNames).sort((a,b)=>b[1].length-a[1].length)){
   if(new RegExp('(?:\\b(?:in|near|around|from|within|live in|study in)\\s+|,\\s*)'+name+'\\b','i').test(q)||q.toLowerCase().endsWith(' '+name.toLowerCase())){state=code;break}
 }
 if(!state){const m=q.match(/\b(?:in|near|around|from|within)\s+([A-Z]{2})\b/);if(m&&stateNames[m[1]])state=m[1]}
 if(!state){const m=q.match(/\b(?:in|near|around)\s+([a-z ]+?)(?:\s+with|\s+and|\s+without|\s+under|,|$)/i);if(m){const raw=m[1].trim().toLowerCase();const hits=schools.filter(s=>s.city?.toLowerCase()===raw);if(hits.length&&new Set(hits.map(s=>s.state)).size===1){state=hits[0].state;city=hits[0].city}}}
 let cip='', credential='3';
 let ranked=goalAliases.filter(([re,c])=>re.test(q)&&programData?.names[c]);if(ranked.length){const a=ranked.find(([re,c])=>c==='5139')||ranked[0];cip=a[1];credential=a[2]}
 else{const matches=fieldMatches(q);if(matches.length&&matches[0].score>=10)cip=matches[0].cip}
 if(/\b(associate|community college|two.year)\b/i.test(q))credential='2';else if(/\b(certificate|diploma|trade school)\b/i.test(q))credential='1';else if(/\b(master|mba|graduate degree)\b/i.test(q))credential='5';else if(/\b(phd|doctorate|doctoral)\b/i.test(q))credential='6';else if(/\b(bachelor|undergraduate|four.year)\b/i.test(q))credential='3';
 const budgetMatch=q.match(/\b(?:under|below|less than|up to|max(?:imum)?)\s+\$?\s*([\d,.]+)\s*(k|thousand)?\b/i);let budget=budgetMatch?Math.round(Number(budgetMatch[1].replace(/,/g,''))*(budgetMatch[2]?1000:1)):'';
 if(!valid(budget)||budget<=0)budget='';
 let priority=/\b(cheap|affordable|costs? low|low cost|keep costs? low|debt|tuition|budget|under \$)\b/i.test(q)?'cost':/\b(earnings|salary|income|pay|well.paid|high paying)\b/i.test(q)?'earn':'balanced';
 return {query:q,cip,credential,state,resident,priority,budget,horizon:'auto',city}
}
function goalCost(p,s,g){if(p&&p[2]>3)return null;const basis=g.resident&&g.state&&s.state===g.state?'instate':s.sector===1?'outstate':'instate';return {amount:s[basis],basis}}
function resolveGoal(g){
 const cred=Number(g.credential), pool=g.cip?(byField.get(g.cip+'|'+cred)||[]):[];
 let all=g.cip?pool.map(p=>({p,s:byId.get(p[0])})).filter(x=>x.s):schools.filter(s=>s.degree===cred).map(s=>({p:null,s}));
 const locationFiltered=all.filter(({s})=>(!g.state||s.state===g.state)&&(!g.city||s.city===g.city));
 const candidates=locationFiltered.map(({s,p})=>{const cost=goalCost(p,s,g);return{s,p,tuition:cost?.amount??null,basis:cost?.basis||null}});
 const affordable=candidates.filter(x=>g.budget===''||!Number(g.budget)||(valid(x.tuition)&&x.tuition<=Number(g.budget)));
 const hz=g.cip?(g.horizon==='auto'?(['5','1','7'].find(h=>affordable.filter(x=>valid(x.p[horizonIndex(h)])).length>=Math.min(3,affordable.length)&&affordable.length>0)||['5','1','7'].sort((a,b)=>affordable.filter(x=>valid(x.p[horizonIndex(b)])).length-affordable.filter(x=>valid(x.p[horizonIndex(a)])).length)[0]):g.horizon):'10';
 const rows=affordable.map(x=>({...x,earn:g.cip?x.p[horizonIndex(hz)]:x.s.earn}));
 const byCost=rows.filter(x=>valid(x.tuition)).sort((a,b)=>a.tuition-b.tuition||((b.earn??-1)-(a.earn??-1)));
 const byEarn=rows.filter(x=>valid(x.earn)).sort((a,b)=>b.earn-a.earn||((a.tuition??Infinity)-(b.tuition??Infinity)));
 const both=rows.filter(x=>valid(x.earn)&&valid(x.tuition));
 const costRank=new Map(both.slice().sort((a,b)=>a.tuition-b.tuition).map((x,i)=>[x.s.id,i]));
 const earnRank=new Map(both.slice().sort((a,b)=>b.earn-a.earn).map((x,i)=>[x.s.id,i]));
 const balanced=both.slice().sort((a,b)=>(costRank.get(a.s.id)+earnRank.get(a.s.id))-(costRank.get(b.s.id)+earnRank.get(b.s.id))||a.tuition-b.tuition);
 const definitions={cost:['Lower tuition',byCost],earn:['Higher reported earnings',byEarn],balanced:['Cost and earnings balance',balanced]};
 const order=g.priority==='cost'?['cost','balanced','earn']:g.priority==='earn'?['earn','balanced','cost']:['balanced','cost','earn'];
 const picks=[],used=new Set();for(const k of order){let [reason,items]=definitions[k],x=items.find(r=>!used.has(r.s.id));if(x){picks.push({...x,reason});used.add(x.s.id)}}
 // If only missing metrics are available, show actual matching options without inventing a recommendation.
 if(picks.length<3)for(const x of rows){if(used.has(x.s.id))continue;picks.push({...x,reason:'Matching program'});used.add(x.s.id);if(picks.length>=3)break}
 return{rows,picks,hz,matched:locationFiltered.length,withCost:rows.filter(x=>valid(x.tuition)).length,withEarn:rows.filter(x=>valid(x.earn)).length}
}
function goalChoiceOptions(){return Object.entries(programData?.names||{}).sort((a,b)=>a[1].localeCompare(b[1])).map(([c,n])=>option(c,n,goalState.cip)).join('')}
function renderGoal(){
 if(!programData)return;
 const result=resolveGoal(goalState);goalCandidates=result.rows;goalPicks=result.picks;
 const f=goalState,g=f.cip?programData.names[f.cip]:'Education options',c=programData.credentials[f.credential]||'Bachelor’s Degree',region=f.city?f.city+', '+(stateNames[f.state]||f.state):f.state?stateNames[f.state]||f.state:'Anywhere in the U.S.';
 const heading=f.cip?g:'Explore degree options';
 const label=f.priority==='cost'?'Keep costs low':f.priority==='earn'?'Earnings potential':'Balance cost and earnings';
 $('#goalBrowse').hidden=true;$('.goal-intro').classList.add('has-results');
 $('#goalResults').innerHTML='<section class="goal-result-section"><div class="goal-result-head"><div><h2>'+esc(heading)+'</h2><p>'+esc(c)+' · '+esc(region)+' · '+esc(label)+'</p></div><button class="outline" type="button" id="goalReset">Clear goal</button></div><details class="goal-refine panel" id="goalRefine"><summary>Refine your goal <span>'+esc(f.budget?money(Number(f.budget))+' annual tuition cap':'Optional preferences')+'</span></summary><div class="goal-refine-grid"><label class="field-control">Field of study<select id="goalCip">'+option('','Any field / undecided',f.cip)+goalChoiceOptions()+'</select></label><label class="field-control">Credential<select id="goalCredential">'+Object.entries(programData.credentials).map(([v,n])=>option(v,n,f.credential)).join('')+'</select></label><label class="field-control">Where to study<select id="goalStateFilter">'+option('','Anywhere',f.state)+Object.entries(stateNames).map(([v,n])=>option(v,n,f.state)).join('')+'</select></label><label class="field-control">Prioritize<select id="goalPriority">'+option('balanced','Balance cost and earnings',f.priority)+option('cost','Lower tuition',f.priority)+option('earn','Reported earnings',f.priority)+'</select></label><label class="field-control">Annual tuition budget (optional)<input type="number" min="0" id="goalBudget" placeholder="No cap" value="'+esc(f.budget)+'"></label><label class="field-control">Earnings horizon<select id="goalHorizon">'+option('auto','Best-covered horizon',f.horizon)+[1,5,7].map(v=>option(v,v+' year'+(v===1?'':'s')+' after completion',f.horizon)).join('')+'</select></label><label class="checkline"><input type="checkbox" id="goalResident" '+(f.resident?'checked':'')+'> I qualify for in-state tuition in the selected state</label></div><button class="primary" id="goalApply">Apply refinements</button></details><div class="result-context"><span><b>'+count(result.rows.length)+'</b> matching '+(f.cip?'programs':'institutions')+' · '+count(result.withEarn)+' with comparable earnings</span><span>'+ (f.cip?result.hz+'-year post-completion median':'10-year earnings after entry')+'</span></div>'+
 (result.picks.length?'<div class="path-cards">'+result.picks.map((x,i)=>'<article class="path-card"><div class="path-reason">'+esc(x.reason)+'</div><div class="path-school"><h3>'+esc(x.s.name)+'</h3><p>'+esc(x.s.city)+', '+esc(x.s.state)+' · '+esc(sectors[x.s.sector]||'')+'</p></div><div class="path-metrics"><div><small>Annual tuition + fees</small><strong>'+money(x.tuition)+'</strong><span class="metric-context">'+(x.basis==='instate'?'In-state / private rate':x.basis==='outstate'?'Out-of-state rate':'Program tuition not available')+'</span></div><div><small>Median earnings</small><strong>'+money(x.earn)+'</strong><span class="metric-context">'+(f.cip?result.hz+' years after completion':'10 years after entry')+'</span></div></div><div class="path-foot"><button class="outline" data-open-school="'+x.s.id+'">School profile</button><button class="primary" data-goal-model="'+i+'">Model my costs</button></div></article>').join('')+'</div><div class="goal-compare-bar"><div><b>See how the paths differ.</b><small>Use the suggested options as a starting point; change aid, housing and loans as needed.</small></div>'+(result.picks.length>1?'<button class="primary" id="goalCompare">Compare first two paths</button>':'')+(f.cip?'<button class="outline" id="goalAllFields">Explore all matching programs</button>':'<button class="outline" data-view="explore">Explore institutions</button>')+'</div>':'<article class="panel empty"><h3>No matching paths under these constraints.</h3><p>Try a different field or credential, broaden the location, or remove the tuition cap. Missing tuition values are excluded when a cap is set.</p><button class="outline" id="goalBroaden">Broaden search</button></article>')+
 '<p class="goal-source">Starting points, not a ranking. '+(f.cip?'Program earnings are observed medians for covered graduates. ':'Institution earnings are for covered students after entry. ')+'Tuition is an institution-wide undergraduate sticker-price proxy, not a program quote. Public out-of-state rates are used unless you indicate in-state eligibility. Missing data are not treated as zero. <button class="text-btn" data-view="sources">Data and methodology</button></p></section>';
}
async function runGoal(q,forcedCip){
 let id=++goalRunId;if(!schools.length){$('#goalResults').innerHTML='<p class="goal-loading">Institution data is loading. Try again in a moment.</p>';return}if(!q.trim()){document.querySelector('#goalQuery')?.focus();return}
 $('#goalSuggestions').hidden=true;$('#goalResults').innerHTML='<p class="goal-loading">Finding relevant pathways…</p>';
 try{await ensurePrograms();if(id!==goalRunId)return;goalState=parseGoal(q);if(forcedCip)goalState.cip=forcedCip;renderGoal()}catch(e){if(id===goalRunId)$('#goalResults').innerHTML='<article class="panel empty">Field data could not load. <button class="outline" id="goalRetry">Retry</button></article>'}
}
function goalScenario(x){const sc=defaultScenario(x.s.id,x.p?pKey(x.p):'');sc.residency=x.basis||'instate';if(x.p){sc.years=x.p[2]===1?1:x.p[2]===2?2:x.p[2]===3?4:2}return sc}
function buildGoalComparison(i){if(!goalPicks[i])return;let first=goalPicks[i],other=goalPicks.find(x=>x.s.id!==first.s.id)||first;scenarios=[goalScenario(first),goalScenario(other)];let h=resolveGoal(goalState).hz;if(goalState.cip&&['1','5','7'].includes(h))goals.horizon=h;goals.location=goalState.city||stateNames[goalState.state]||'';savePlan();showView('planner')}
function initGoal(){ensurePrograms().catch(()=>{});$('#goalQuery').disabled=false;$('#goalSubmit').disabled=false}
document.querySelector('#goalForm')?.addEventListener('submit',e=>{e.preventDefault();runGoal($('#goalQuery').value)});
document.addEventListener('input',e=>{if(e.target.id!=='goalQuery'||!programData)return;let v=e.target.value.trim(),matches=v.length>=3?fieldMatches(v):[],el=$('#goalSuggestions');el.hidden=matches.length===0;el.innerHTML=matches.slice(0,4).map(x=>'<button type="button" data-goal-choice="'+x.cip+'"><b>'+esc(x.name)+'</b><small>Field of study</small></button>').join('')});
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.example){$('#goalQuery').value=b.dataset.example;runGoal(b.dataset.example)}if(b.dataset.goalChoice){let q=$('#goalQuery').value;const name=programData.names[b.dataset.goalChoice];if(q.length<name.length/2)q=name;$('#goalQuery').value=q;runGoal(q,b.dataset.goalChoice)}
 if(b.id==='goalReset'){++goalRunId;$('.goal-intro').classList.remove('has-results');$('#goalQuery').value='';$('#goalResults').innerHTML='';$('#goalBrowse').hidden=false;$('#goalSuggestions').hidden=true;goalPicks=[]}
 if(b.id==='goalApply'){goalState.cip=$('#goalCip').value;goalState.credential=$('#goalCredential').value;const ns=$('#goalStateFilter').value;if(ns!==goalState.state)goalState.city='';goalState.state=ns;goalState.priority=$('#goalPriority').value;goalState.budget=$('#goalBudget').value;goalState.horizon=$('#goalHorizon').value;goalState.resident=$('#goalResident').checked;renderGoal();$('#goalRefine').open=true}
 if(b.id==='goalBroaden'){goalState.state='';goalState.city='';goalState.budget='';renderGoal()}
 if(b.id==='goalCompare')buildGoalComparison(0);
 if(b.dataset.goalModel!==undefined)buildGoalComparison(Number(b.dataset.goalModel));
 if(b.id==='goalAllFields'){fieldCode=goalState.cip;fieldCredential=goalState.credential;fieldHorizon=resolveGoal(goalState).hz;fieldSchool=goalState.city||goalState.state;fieldSort=goalState.priority==='cost'?'tuition':'earn';fieldLimit=35;showView('fields')}
 if(b.id==='goalRetry')runGoal($('#goalQuery').value)
});
