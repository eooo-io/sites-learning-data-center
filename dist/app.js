import {nodes,edges,byId,network,cooling,power} from './catalog.js';
const $=id=>document.getElementById(id);
import {heatWalk} from "./heat-walk.js";
import {dataWalk,powerWalk,energized} from './flow-walks.js';
import {modelWalk,peerWalk,controlWalk} from './worker-walks.js';
import {renderWalkPanel} from './worker-panel.js';
import {outageWalk,splitFailureWalk} from './outage.js';
import {enterIncident,incidentFrame,drawIncidentMap} from './outage-panel.js';
const tours={outage:outageWalk,splitfail:splitFailureWalk,model:modelWalk,peer:peerWalk,feedback:controlWalk,signal:dataWalk,supply:powerWalk,journey:heatWalk,
 tour:[['campus','Walk the campus','Find the electrical yard, rack hall and outdoor cooling plant. Each supports the same inference request.'],['hall','Open the compute hall','Look for the two rack rows. Toggle the roof or wall to see their service corridors.'],['rack','Enter the inference rack','Find the server, its rack switch, its power feed and its coolant manifold.'],['server','Pull out the server','The sled carries processors, memory and a network interface. The exploded view separates it from the surrounding racks.'],['gpu','Meet the accelerator','The forward pass you saw in Transformer Observatory happens here. Model weights stay resident while the worker handles requests.'],['plate','Follow the heat','The cold plate takes heat from the GPU. Follow the manifold to see where the heat leaves the rack.'],['rejection','Return outdoors','The facility loop carries heat to these coils. Fans move outside air through them.']].map(([id,title,text])=>({id,title,text})),
 request:network.activity,power:power.activity,heat:cooling.activity
};
const modeNames={outage:'When a rack goes dark',splitfail:'GPU stage failure',model:'Follow the model',peer:'GPU interconnect',feedback:'Cooling feedback',signal:'Follow the data',supply:'Follow the power',journey:'Follow the heat',tour:'Campus tour',request:'One request',power:'Backup power',heat:'Thermal response'};
let section=true;
let rear=false,door=false,lid=false,plateLift=false;
let view=null,index=0,mode='tour',activeTour=false,selected='campus',map=false,flow='',roof=true,wall=true,sled=false,collapsed=false,timer=null;
function pressed(el,val){el.setAttribute('aria-pressed',String(val))}
function theme(){const dark=document.documentElement.classList.contains('dark');$('theme').textContent=dark?'☀ Light':'☾ Dark';$('theme').setAttribute('aria-label',dark?'Switch to light mode':'Switch to dark mode')}
theme();$('theme').onclick=()=>{const dark=document.documentElement.classList.toggle('dark');try{localStorage.setItem('dc-theme',dark?'dark':'light')}catch{}theme()};
function dest(id,step=false){const h=step?'tour/'+mode+'/'+(index+1):id;if(location.hash.slice(1)===h)read();else location.hash=h}
function link(id,label){const a=document.createElement('a');a.href='#'+id;a.textContent=label||byId.get(id).name;return a}
function unique(ids){return [...new Set(ids.filter(id=>byId.has(id)))]}
const sledNodes=['server','gpu','nic','psu','hbm','host-cpu','dimm','fabric-link','peer-gpu','plate'];
function read(){
 const bits=location.hash.slice(1).split('/');activeTour=bits[0]==='tour'&&Object.hasOwn(tours,bits[1]);
 if(activeTour){mode=bits[1];index=Math.max(0,Math.min(tours[mode].length-1,(parseInt(bits[2])||1)-1));selected=tours[mode][index].id;
 flow=({model:index>=1&&index<=4?'model':'',peer:'peer',feedback:'control',signal:'data',supply:'power',journey:index>=4?'heat':'',tour:index>=5?'heat':'',request:'data',heat:'heat',power:'power'})[mode];
 }else{selected=byId.has(bits[0])?bits[0]:'campus';stop()}
 if(selected!=='campus'){roof=true;wall=true}sled=sledNodes.includes(selected);const step=activeTour?tours[mode][index]:{};section=true;if(step.installed)sled=false;rear=!!step.rear;door=sled;lid=sled&&step.lid!==false;plateLift=!!step.plate;collapsed=false;paint(true)
}
function drawMap(){
 const box=$('map');box.replaceChildren();
 const incident=incidentFrame();if(incident){drawIncidentMap(box,incident);return}
 const routes=[];
 for(const [kind,labels] of Object.entries({model:{storage:'Checkpoint transfer'},peer:{gpu:'Stage A → stage B'},control:{'return-probe':'Sensor reading → fan command'},data:{fiber:'Request'},power:{utility:'Utility feed',generator:'Standby feed'},heat:{gpu:'Heat rejection','cpu-rack':'Air cooling'}})){
   const source=activeTour?tours[mode][index].source:null;
   const links=edges.filter(e=>e.flow===kind&&energized(e,source)), starts=unique(links.map(e=>e.from)).filter(id=>!links.some(e=>e.to===id));
   function walk(path){
     const outgoing=links.filter(e=>e.from===path.at(-1)&&!path.includes(e.to));
     if(!outgoing.length)routes.push([(kind==='data'&&activeTour&&tours[mode][index].direction==='return'?'Streamed response':null)||labels[path[0]]||(path[0]==='ups'?'Battery bridge':byId.get(path[0]).name),kind,path]);
     else for(const e of outgoing)walk([...path,e.to]);
   }
   for(const start of starts)walk([start]);
 }
 for(const [label,kind,ids] of routes){
 if(flow&&flow!==kind)continue;const heading=document.createElement('h3');heading.textContent=label;box.append(heading);const row=document.createElement('div');row.className='route';
 const reverse=activeTour&&tours[mode][index].direction==='return'&&kind==='data';
 unique(reverse?[...ids].reverse():ids).forEach((id,i)=>{if(i){const arrow=document.createElement('span');arrow.textContent='→';row.append(arrow)}const b=document.createElement('button');b.textContent=byId.get(id).name;b.className=id===selected?'current':'';b.onclick=()=>dest(id);row.append(b)});box.append(row)
 }
 if(!box.querySelector('.current')){const h=document.createElement('h3');h.textContent='Selected component';box.append(h,link(selected))}
}
function list(){
 const q=$('find').value.trim().toLowerCase(),items=nodes.filter(n=>(n.name+' '+n.system).toLowerCase().includes(q));
 $('list').replaceChildren(...items.map(n=>link(n.id)));if(!items.length)$('list').textContent='No matching equipment.';
}
function paint(focus){
 const n=byId.get(selected),step=tours[mode][index];
 $('name').textContent=n.name;$('what').textContent=n.what;$('input').textContent=n.input;$('output').textContent=n.output;
 let parents=[],p=n;while(p?.parent){p=byId.get(p.parent);if(!p)break;parents.unshift(p)}
 $('crumb').replaceChildren();for(const a of parents)$('crumb').append(link(a.id),document.createTextNode(' / '));$('crumb').append(n.system.toUpperCase());
 const related=unique([...edges.filter(e=>e.from===selected).map(e=>e.to),...nodes.filter(o=>o.parent===selected).map(o=>o.id),...edges.filter(e=>e.to===selected).map(e=>e.from),n.parent]);
 $('links').replaceChildren(...related.slice(0,9).map(id=>link(id)));
 $('details').hidden=collapsed;$('dismiss').textContent=collapsed?'+':'−';$('dismiss').setAttribute('aria-expanded',String(!collapsed));$('dismiss').setAttribute('aria-label',(collapsed?'Expand':'Collapse')+' component inspector');
 $('stageName').textContent=n.name;$('stageMeta').textContent=map?'Logical connections':sled?'Server detail · exploded view':roof?'Architectural cutaway':'Building envelope';
 $('hint').textContent=map?'Scroll to follow the connections':'Drag to orbit · Pinch to zoom';
 $('map').hidden=!map;$('canvas').hidden=map;$('markers').hidden=map;$('plus').hidden=$('minus').hidden=map;
 pressed($('three'),!map);pressed($('two'),map);pressed($('roof'),roof);pressed($('wall'),wall);pressed($('sled'),sled);
 for(const b of document.querySelectorAll('[data-flow]'))pressed(b,b.dataset.flow===flow);
 for(const b of $('modes').children)pressed(b,b.dataset.mode===mode);
 $('counter').textContent=modeNames[mode]+' · '+(index+1)+' / '+tours[mode].length;$('lessonTitle').textContent=step.title;$('lessonText').textContent=step.text;
 $('prev').disabled=index===0;$('next').textContent=index===tours[mode].length-1?'Restart':'Next step';
 $('tourbar').hidden=!activeTour;$('tourStep').textContent=$('counter').textContent;$('tourHeading').textContent=step.title;$('tourPrimer').textContent=step.text;$('tourPrev').disabled=index===0;
 for(const [id,val] of [['rear',rear],['door',door],['lid',lid],['plateLift',plateLift]])pressed($(id),val);
 function updateIncident(){
   const frame=incidentFrame();
   view?.incident(frame);
   if(frame&&!frame.split)$('stageMeta').textContent=frame.gateway;
   if(map)drawMap();
 }
 enterIncident(activeTour?mode:'',index,updateIncident);
 view?.incident(incidentFrame());
 const lab=!!incidentFrame();
 $('play').disabled=lab;if(lab)stop();
 if(lab){$('stageName').textContent=mode==='outage'?'Inference hall · outage replay':'Two-stage model';$('stageMeta').textContent=incidentFrame().gateway||(map?'Logical connections':'Live simulation');}
 renderWalkPanel(mode,index,activeTour);
 const shot=activeTour?step:{};
 if(shot.meter)$('stageMeta').textContent=shot.meter;
 $('section').hidden=!shot.study||map;
 $('section').textContent=section?'Reassemble':'Show cutaway';
 if(activeTour && step.source)$('stageMeta').textContent=({grid:'Utility feed active',battery:'Battery bridge active',standby:'Generator feed active'})[step.source];
 else if(activeTour && step.direction==='return')$('stageMeta').textContent='Returning to the client';
 if(map)drawMap();view?.cut(roof,wall,sled,{door,lid,plate:plateLift}, {...shot,rear,study:section?shot.study:null,notes:section?shot.notes:null});view?.flow(flow,activeTour&&step.direction==='return');if(focus)view?.aim(selected);
}
function stop(){if(timer)clearInterval(timer);timer=null;$('play').textContent='Play sequence'}
function go(m,i){mode=m;index=i;dest(null,true)}
function changeView(on){map=on;paint(false);view?.active(!on)}
$('three').onclick=()=>changeView(false);$('two').onclick=()=>changeView(true);
$('home').onclick=()=>{stop();roof=wall=true;sled=false;flow='';dest('campus')};
$('roof').onclick=()=>{roof=!roof;paint(false)};$('wall').onclick=()=>{wall=!wall;paint(false)};
$('sled').onclick=()=>{if(!sledNodes.includes(selected))dest('server');else{sled=!sled;lid=door=sled;plateLift=false;paint(true)}};
$('rear').onclick=()=>{stop();if(selected!=='rack'||!rear){go('journey',0)}else{dest('rack')}};
$('door').onclick=()=>{if(selected!=='rack'){go('journey',0);return}door=!door;paint(false)};
$('lid').onclick=()=>{if(!sled){go('journey',2);return}lid=!lid;if(!lid)plateLift=false;paint(true)};
$('plateLift').onclick=()=>{if(!sled){go('journey',3);return}plateLift=!plateLift;if(plateLift)lid=true;paint(true)};
$('section').onclick=()=>{section=!section;paint(false)};
$('minus').onclick=()=>view?.zoom(1.25);$('plus').onclick=()=>view?.zoom(.8);$('dismiss').onclick=()=>{collapsed=!collapsed;paint(false)};
for(const b of document.querySelectorAll('[data-flow]'))b.onclick=()=>{flow=flow===b.dataset.flow?'':b.dataset.flow;paint(false)};
for(const [m,name] of Object.entries(modeNames)){const b=document.createElement('button');b.textContent=name;b.dataset.mode=m;b.onclick=()=>{stop();go(m,0)};$('modes').append(b)}
$('start').onclick=()=>{stop();go('tour',0);document.querySelector('.atlas').scrollIntoView({block:'start'})};
$('prev').onclick=()=>{stop();go(mode,Math.max(0,index-1))};$('next').onclick=()=>{stop();go(mode,(index+1)%tours[mode].length)};
$('tourPrev').onclick=()=>$('prev').click();$('tourNext').onclick=()=>$('next').click();
$('play').onclick=()=>{if(timer){stop();return}if(!activeTour||index===tours[mode].length-1)go(mode,0);$('play').textContent='Pause';timer=setInterval(()=>{if(index===tours[mode].length-1)stop();else go(mode,index+1)},3500)};
function queue(){const enabled=!!$('prediction').value;$('rate').disabled=!enabled;const rate=+$('rate').value;$('rateVal').textContent=rate;
 if(!enabled){$('result').textContent='Choose a prediction to run the experiment.';return}
 const run=network.simulate(rate);$('result').textContent='Mean queue delay: '+run.meanDelayMs.toLocaleString(undefined,{maximumFractionDigits:1})+' ms · '+run.requests+' requests in 10 s. Simulated with evenly spaced arrivals and an initially empty queue.'}
$('prediction').onchange=queue;$('rate').oninput=queue;$('resetQ').onclick=()=>{$('prediction').value='';$('rate').value=4;queue()};
$('canvas').addEventListener('manualorbit',stop);$('find').oninput=list;window.addEventListener('hashchange',read);list();read();
try{const {viewer}=await import('./view.js');view=viewer(id=>{if(id==='gpu'&&!activeTour)go('journey',2);else dest(id)});paint(true)}catch(err){console.error(err);changeView(true);$('three').disabled=true;$('three').title='3D rendering unavailable'}
