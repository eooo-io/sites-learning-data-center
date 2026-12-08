import {nodes,edges,byId,point} from '../dist/catalog.js';
const routes=[['data','fiber','gpu'],['power','utility','gpu'],['heat','gpu','rejection']];
const missing=edges.filter(e=>!byId.has(e.from)||!byId.has(e.to)||e.fromPort&&!byId.get(e.from).ports?.[e.fromPort]||e.toPort&&!byId.get(e.to).ports?.[e.toPort]);
const incomplete=routes.filter(([flow,start,end])=>{
 const seen=new Set([start]);for(const _ of nodes)for(const e of edges)if(e.flow===flow&&seen.has(e.from))seen.add(e.to);
 return !seen.has(end);
});
const seams=[['nic','in',[.22,1.3,-.48]],['psu','in',[-.22,1.3,-.48]]];
const contact=edges.find(e=>e.from==='gpu'&&e.to==='plate');
const misaligned=seams.filter(([id,p,v])=>Math.hypot(...point(id,p).map((x,i)=>x-v[i]))>.002).map(x=>x[0]);
if(!contact||Math.hypot(...point('gpu',contact.fromPort).map((x,i)=>x-point('plate',contact.toPort)[i]))>.002)misaligned.push('GPU-to-plate contact');
const result={components:nodes.length,edges:edges.length,duplicateIds:nodes.length-byId.size,unresolvedEndpoints:missing.length,misaligned,incompleteRoutes:incomplete};
console.log(JSON.stringify(result,null,2));if(result.duplicateIds||missing.length||misaligned.length||incomplete.length)process.exitCode=1;
const {modules,network,power,cooling}=await import('../dist/catalog.js');
const {assemble,cut}=await import('../dist/geometry.js');
const fitted=assemble(modules,{deferDetails:true});fitted.loadDetails();cut(fitted.model,true,true,.8);
const pickable=new Set();fitted.model.traverse(o=>{if(o.isMesh)pickable.add(o.userData.id)});
for(const n of nodes){
 if(!pickable.has(n.id)||!n.what||!n.input||!n.output)throw Error('Missing component handoff: '+n.id);
 const parents=new Set([n.id]);let p=n;
 while(p.parent){if(parents.has(p.parent)||!byId.has(p.parent))throw Error('Invalid hierarchy: '+n.id);parents.add(p.parent);p=byId.get(p.parent)}
}
for(const m of [network,power,cooling])for(const step of m.activity)if(!byId.has(step.id))throw Error('Invalid activity stop');
for(let rate=1;rate<=8;rate++){
 const r=network.simulate(rate),expected=Math.max(0,250-1000/rate)*(r.requests-1)/2;
 if(Math.abs(r.meanDelayMs-expected)>1e-6)throw Error('Queue mismatch at '+rate);
}
const {heatWalk}=await import('../dist/heat-walk.js');
for(const step of heatWalk){
 if(!byId.has(step.id))throw Error('Missing heat-tour stop');
 if(step.track && !edges.some(e=>e.flow==='heat'&&e.from===step.track[0]&&e.to===step.track[1]))throw Error('Missing heat-tour physical route');
}
const pieces=[];
fitted.model.traverse(o=>{if(o.userData.plate||o.userData.lid||o.userData.door)pieces.push(o)});
for(const action of ['door','lid','plate','cap'])if(!pieces.some(o=>o.userData[action]))throw Error('Missing articulated part '+action);
cut(fitted.model,true,true,0,{door:0,lid:0,plate:0});
const rest=pieces.map(o=>[o.position.clone(),o.rotation.y]);
cut(fitted.model,true,true,.8,{door:1,lid:1,plate:1});
for(const [i,o] of pieces.entries())if(o.position.equals(rest[i][0])&&o.rotation.y===rest[i][1])throw Error('Stationary articulated part');
cut(fitted.model,true,true,0,{door:0,lid:0,plate:0});
for(const [i,o] of pieces.entries())if(!o.position.equals(rest[i][0])||o.rotation.y!==rest[i][1])throw Error('Cutaway reset drift');
const {dataWalk,powerWalk,energized}=await import('../dist/flow-walks.js');
for(const [flow,walk] of [['data',dataWalk],['power',powerWalk]]){
 for(const step of walk){
   if(!byId.has(step.id))throw Error('Missing stop in '+flow);
   if(step.track && !edges.some(e=>e.flow===flow&&step.track[0]===e.from&&step.track[1]===e.to))throw Error('Disconnected camera track');
   if(step.study && !fitted.model.children.some(o=>o.userData.study===step.study&&o.userData.id===step.id))throw Error('Missing cutaway');
 }
}
for(const [source,expected] of [['grid',['utility']],['battery',['ups']],['standby',['generator']]]){
 const active=edges.filter(e=>e.flow==='power'&&energized(e,source));
 const roots=[...new Set(active.map(e=>e.from))].filter(id=>!active.some(e=>e.to===id));
 if(roots.join()!==expected.join())throw Error('Incorrect power origin '+source);
 let seen=new Set(roots);
 for(const n of nodes)for(const e of active)if(seen.has(e.from))seen.add(e.to);
 if(!seen.has('gpu'))throw Error('Lost rack continuity during '+source);
}
const {modelWalk,peerWalk,controlWalk,serve,pipeline,initialPlant,samplePlant}=await import('../dist/worker-walks.js');
for(const [kind,walk] of [['model',modelWalk],['peer',peerWalk],['control',controlWalk]]){
 for(const step of walk){
   if(!byId.has(step.id)||step.track&&!edges.some(e=>e.flow===kind&&e.from===step.track[0]&&e.to===step.track[1]))throw Error('Missing serving walk route: '+step.title);
 }
}
if(serve(true).checkpointGiB!==0||serve(false).residentGiB!==8||pipeline([2,1,-1,3]).score!==5)throw Error('Serving example mismatch');
const first=samplePlant({...initialPlant(),load:80});
let settled=first;for(let i=0;i<80;i++)settled=samplePlant(settled);
if(first.temp<=35||first.fan<=40||Math.abs(settled.temp-35)>.05||Math.abs(settled.fan-80)>.1)throw Error('Feedback loop failed to settle');

const incident=await import('../dist/outage.js');
const {strict:assert}=await import('node:assert');
for(let run=0;run<3;run++){
 const s=incident.newRun(run);
 incident.interrupt(s);incident.advance(s,1);
 assert.equal(incident.readyWorker(s),'');assert.equal(s.backlog,1);
 incident.advance(s,1);
 if(run===1){
   assert.equal(s.loaded,0);assert.equal(s.served,0);
   incident.advance(s,4);assert.equal(s.loaded,8);assert.equal(incident.readyWorker(s),'');
   incident.advance(s,1);
 }
 assert.equal(incident.readyWorker(s),run===0?'A2':'B1');assert.equal(s.served,1);
 assert.equal(s.retried,false);
 if(run===2){
   s.arrivals=8;incident.advance(s,5);assert.equal(s.backlog,20);
   incident.retry(s);assert.equal(s.retryPosition,17);
   s.arrivals=2;incident.advance(s,15);assert.equal(s.backlog,0);
 }else incident.retry(s);
 assert.equal(s.retried,true);
}
