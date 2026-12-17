const fs=require('fs'),vm=require('vm'),assert=require('assert');
const elements=new Map();const fake=()=>({value:'',textContent:'',innerHTML:'',hidden:false,classList:{toggle(){},add(){},remove(){}},addEventListener(){},insertAdjacentHTML(){},querySelector(){return fake()},insertBefore(){},dataset:{}});
const document={querySelector(s){if(!elements.has(s))elements.set(s,fake());return elements.get(s)},querySelectorAll(){return[]},addEventListener(){},createElement(){return fake()}};
const ctx=vm.createContext({console,document,localStorage:{getItem:()=>null,setItem(){}},sessionStorage:{getItem:()=>null,setItem(){}},fetch:()=>new Promise(()=>{}),window:{scrollTo(){}},setTimeout,clearTimeout,AbortSignal,URLSearchParams,assert,require});
vm.runInContext(fs.readFileSync('dist/app.js','utf8')+'\n'+fs.readFileSync('dist/value.js','utf8')+'\n'+fs.readFileSync('dist/goal.js','utf8'),ctx);
vm.runInContext(`
const inst=require('../dist/institutions.json')
addSchools(inst)
programData=require('../dist/programs.json')
regionData=require('../dist/regions.json')
for (const p of programData.rows) {if(!byProgramSchool.has(p[0]))byProgramSchool.set(p[0],[]);byProgramSchool.get(p[0]).push(p);let k=pKey(p);if(!byField.has(k))byField.set(k,[]);byField.get(k).push(p)}
assert.equal(schools.length,5747)
assert.equal(programData.rows.length,215131)
assert(regionData.regions.length>400)
let s=byId.get(163286);residency='instate';credits=30;duration=4;calcRender(s)
const fixed=$('#creditCost').textContent, annual=$('#annualPrice').textContent
credits=24;calcRender(s)
assert.equal($('#creditCost').textContent,fixed);assert.notEqual($('#annualPrice').textContent,annual);assert.equal($('#annualPrice').textContent,money(s.instate*24/30))
let sc=defaultScenario(163286,'1107|3');sc.loan=20000;sc.aid=3000;sc.credits=24;sc.years=4;sc.salaryOverride=75000
let calc=computeScenario(sc);assert.equal(calc.annualTuition,s.instate*.8);assert.equal(calc.total,(s.instate*.8+sc.living+sc.other-sc.aid)*4);assert(calc.monthly>0);assert.equal(calc.real,75000)
sc.practiceRegion=regionData.regions.find(r=>r.name==='California').id;calc=computeScenario(sc);assert.notEqual(calc.real,75000)
assert.equal(weightedScore([{value:100,weight:4},{value:null,weight:4},{value:50,weight:2}]).coverage,60)
fieldCode='1107';fieldCredential='3';fieldHorizon='1';fieldSort='earn';assert(fieldRows().length>100)
scenarios=[sc,defaultScenario(151351)];renderPlanner();assert($('#plannerBody').innerHTML.includes('data-goal="budget"'));assert($('#scenarioCards').innerHTML.includes('Intended practice region'));assert($('#result-0').innerHTML.includes('Modeled total cost'));assert($('#result-0').innerHTML.includes('optional goal fit'))
renderFields();assert($('#fieldResults').innerHTML.includes('Median 1-year earnings'));
let nursing=parseGoal('Become a nurse in Maryland and keep debt low');assert.equal(nursing.cip,'5138');assert.equal(nursing.state,'MD');assert.equal(nursing.priority,'cost');
let paths=resolveGoal(nursing);assert(paths.rows.length>0);assert(paths.picks.every(x=>x.s.state==='MD'&&x.p[1]==='5138'&&x.p[2]===3));assert(new Set(paths.picks.map(x=>x.s.id)).size===paths.picks.length);assert(paths.picks.every(x=>x.basis==='outstate'||x.s.sector!==1));
let affordable=parseGoal('Study computer science under $25k');assert.equal(affordable.cip,'1107');assert.equal(affordable.budget,25000);assert(resolveGoal(affordable).picks.every(x=>x.tuition<=25000));
let unsure=parseGoal('I want an affordable degree');assert.equal(unsure.cip,'');assert(resolveGoal(unsure).picks.length===3);
goalState=nursing;renderGoal();assert($('#goalResults').innerHTML.includes('matching programs'));assert($('#goalResults').innerHTML.includes('Compare first two paths')||paths.picks.length===1);
assert(!$('#goalResults').innerHTML.includes('/100'));
console.log('Passed goal matching, geographic and budget filters, distinct pathway picks, no-score initial results.');
console.log('Passed: national datasets, fixed credit rate, variable annual cost, loan and regional calculations, score coverage, field filters and generated planner/table markup')
`,ctx,{timeout:20000});
