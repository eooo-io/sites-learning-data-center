import {serve,pipeline,initialPlant,samplePlant} from './worker-walks.js';
let copied=0,sent=false, transferred=false, simulation=initialPlant(), history=[simulation];
const panel=document.getElementById('walkExperiment');
function button(label,fn){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;panel.append(b)}
function line(text){const p=document.createElement('p');p.textContent=text;panel.append(p)}
function branch(label,href){const a=document.createElement('a');a.textContent=label;a.href=href;panel.append(a)}
export function renderWalkPanel(mode,index,active){
 panel.replaceChildren();
 const repaint=()=>{
   const slot=[...panel.querySelectorAll('button')].indexOf(document.activeElement);
   renderWalkPanel(mode,index,active);
   if(slot>=0)panel.querySelectorAll('button')[slot]?.focus({preventScroll:true});
 };
 if(active&&mode==='model'){
   if(index===0){sent=false;copied=0}
   const resident=index<4?0:index===4?copied:8;
   line(index<6?'Checkpoint in GPU memory · '+resident+' / 8 GiB':sent?'Second prompt served · '+serve(true).checkpointGiB+' GiB reread · '+serve(true).residentGiB+' GiB still resident · a new forward pass ran.':'First prompt served · cold startup read '+serve(false).checkpointGiB+' GiB. How much will request two read?');
   const m=document.createElement('meter');m.max=8;m.value=resident;m.setAttribute('aria-label','Resident checkpoint in GiB');panel.append(m);
   if(index===4)button(copied===8?'Replay load':'Copy next 1 GiB chunk',()=>{copied=copied===8?0:copied+1;repaint()});
   if(index===1)branch('Choose a checkpoint in LLM Lab ↗','https://llm.eoooio.chatgpt.site/capstone.html');
   if(index===6){button(sent?'Replay comparison':'Send second prompt',()=>{sent=!sent;repaint()});branch('Inspect the forward pass ↗','https://transformer.eoooio.chatgpt.site/#signal-map')}
 }else if(active&&mode==='peer'){
   const x=[2,1,-1,3],out=pipeline(x);
   line('GPU A · sample input ['+x.join(', ')+'] → activation ['+out.activation.join(', ')+']');
   if(transferred)line('GPU B · received ['+out.activation.join(', ')+'] → toy score '+out.score+'. One intermediate message crossed the link.');
   else line('GPU B · awaiting activation');
   button(transferred?'Reset transfer':'Send activation',()=>{transferred=!transferred;repaint()});
   branch('Return to the data tour','#tour/signal/8');
   if(index===2)branch('Optional · Lose one GPU','#tour/splitfail/1');
 }else if(active&&mode==='feedback'){
   line('Simulated · '+simulation.time+' s · '+simulation.load+' kW load · '+simulation.temp.toFixed(1)+' °C return · '+Math.round(simulation.fan)+'% fan command');
   const plot=document.createElementNS('http://www.w3.org/2000/svg','svg');
   plot.setAttribute('viewBox','0 0 300 44');plot.setAttribute('role','img');plot.setAttribute('aria-label','Recent return temperatures in degrees Celsius: '+history.map(s=>s.temp.toFixed(1)).join(', '));
   const trace=document.createElementNS(plot.namespaceURI,'polyline');trace.setAttribute('points',history.map((s,i)=>[3+i*294/23,40-(s.temp-30)*2.5].join(',')).join(' '));trace.setAttribute('fill','none');trace.setAttribute('stroke','currentColor');trace.setAttribute('stroke-width','2');plot.append(trace);panel.append(plot);
   button(simulation.load===40?'Double load':'Restore base load',()=>{simulation={...simulation,load:simulation.load===40?80:40};repaint()});
   button('Advance 5 s',()=>{simulation=samplePlant(simulation);history=[...history,simulation].slice(-24);repaint()});
   button('Reset simulation',()=>{simulation=initialPlant();history=[simulation];repaint()});branch('Return to the heat tour','#tour/journey/7');
 }else if(active&&mode==='signal'&&index===7)branch('Optional · Follow a computation across GPUs','#tour/peer/1');
 else if(active&&mode==='journey'&&index===6)branch('Optional · Follow a cooling control signal','#tour/feedback/1');
 panel.hidden=!panel.childElementCount;
}
