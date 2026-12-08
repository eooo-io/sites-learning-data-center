import {newRun,readyWorker,interrupt,advance,retry,nextEvent,gateway,rackStatus} from './outage.js';
import {pipeline} from './worker-walks.js';

const root=document.getElementById('incident');
const get=id=>document.getElementById(id);
const words='A warm model can answer the next prompt.'.split(' ');
let key='',state,typed=0,clock,refreshScene,peerOnline=true,peerResult='';
const rackName=id=>id==='A2'?'Rack A · server A2':'Rack B · server B1';
const button=(id,label,show=true)=>{const b=get(id);b.textContent=label;b.hidden=!show};
function stream(){
  get('streamText').textContent=words.slice(0,typed).join(' ')+(typed<words.length?' …':'');
}
function introStream(){
  clearInterval(clock);typed=1;stream();
  const limit=5;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){typed=limit;stream();return}
  clock=setInterval(()=>{typed++;stream();if(typed>=limit)clearInterval(clock)},380);
}
export function enterIncident(mode,index,refresh){
  refreshScene=refresh;
  const next=mode==='outage'?'rack'+index:mode==='splitfail'?'split':'';
  root.hidden=!next;
  if(next===key)return;
  clearInterval(clock);key=next;
  if(!key)return;
  get('rackLab').hidden=key==='split';get('splitLab').hidden=key!=='split';
  if(key==='split'){peerOnline=true;peerResult='';drawSplit();return}
  state=newRun(index);introStream();draw();
}
export function incidentFrame(){
  if(!key)return null;
  if(key==='split')return {split:true,online:peerOnline};
  return {...rackStatus(state),run:state.run,down:state.time!==null,worker:readyWorker(state),gateway:gateway(state)};
}
function draw(){
  const s=state,w=readyWorker(s),statuses=rackStatus(s),down=s.time!==null;
  get('simTime').textContent=down?'T + '+s.time+' s':'Before outage';
  get('rackAValue').textContent=statuses.a;get('rackBValue').textContent=statuses.b;
  get('routeValue').textContent=gateway(s);
  get('visitorOne').textContent=s.retried?'Retry completed on '+w:s.retryPosition?'Retry queued · position '+s.retryPosition:down?'Interrupted on A1':'Streaming on A1';
  if(s.retried){get('streamText').textContent=words.join(' ')}
  get('visitorTwo').textContent=!down?'Arrives when the outage begins':s.served?'Answered by '+rackName(w):'Waiting at the gateway';
  let message='Watch the first visitor’s answer. Which visitor can a second copy help?';
  if(down && s.time<2)message='The stream broke immediately. The gateway still has its last healthy reading. One new prompt is waiting.';
  else if(down && !w)message=s.loaded===8?'The checkpoint is resident. The replacement still has to pass its readiness check.':'The health check removed Rack A. The replacement in Rack B is loading the 8 GiB checkpoint from shared storage.';
  else if(w)message=s.run===2?'A rack is a failure domain: its servers can disappear together. The copy in Rack B can take new work. Try eight arrivals per second against its capacity of four.':(s.retried?'The retry ran from the original prompt and produced a complete answer.':'The next visitor received an answer. The first visitor can retry from the original prompt. Their earlier stream stays interrupted.');
  get('incidentMessage').textContent=message;
  get('trafficLab').hidden=!(s.run===2&&w);
  get('arrivals').textContent=s.arrivals+' requests/s';
  get('queued').textContent=String(s.backlog);
  get('trafficChange').textContent=s.arrivals===2?'Increase arrivals to 8/s':'Reduce arrivals to 2/s';
  button('fault',s.run===0?'Take server A1 offline':'Take Rack A offline',!down);
  button('incidentAdvance',s.time<2?'Wait for health check (+2 s)':s.loaded===8?'Run readiness check (+1 s)':'Load next 2 GiB (+1 s)',down&&!w);
  button('retryPrompt','Retry first prompt',!!w&&!s.retried&&!s.retryPosition);
  get('incidentNext').hidden=!w;get('incidentNext').href=s.run<2?'#tour/outage/'+(s.run+2):'#tour/splitfail/1';
  get('incidentNext').textContent=['Next: lose the rack','Next: move a copy and replay','Optional: lose one GPU'][s.run];
  refreshScene();
}
function drawSplit(){
  get('splitStatus').textContent=peerOnline?'GPU A online · GPU B online':'GPU A online · GPU B offline';
  get('splitResult').textContent=peerResult||'GPU A has computed [3, 0, 1, 3]. Can it finish this model on its own?';
  button('peerPower',peerOnline?'Disable GPU B':'Restore GPU B');refreshScene();
}
get('fault').onclick=()=>{clearInterval(clock);interrupt(state);draw()};
get('incidentAdvance').onclick=()=>{advance(state,nextEvent(state));draw()};
get('retryPrompt').onclick=()=>{retry(state);draw()};
get('trafficChange').onclick=()=>{state.arrivals=state.arrivals===2?8:2;draw()};
get('trafficTick').onclick=()=>{advance(state,5);draw()};
get('incidentReset').onclick=()=>{state=newRun(state.run);introStream();draw()};
get('peerPower').onclick=()=>{peerOnline=!peerOnline;peerResult='';drawSplit()};
get('tryToken').onclick=()=>{peerResult=peerOnline?'GPU B computed the final toy score of '+pipeline([2,1,-1,3]).score+'. The worker can choose a token.':'Activation arrived at the link. GPU B is offline. No final score or token was produced.';drawSplit()};

export function drawIncidentMap(box,frame){
  const title=document.createElement('h3');title.textContent=frame.split?'One model split across two devices':'Request routing during this run';
  const steps=frame.split?[['GPU A','First layers · activation ready'],['Interconnect','Activation transfer'],['GPU B',frame.online?'Final layers · online':'Final layers · offline']]:[['Gateway',frame.gateway],['Rack A',frame.a],['Rack B',frame.b]];
  const diagram=document.createElement('dl');diagram.className='incidentMap';
  for(const [name,value] of steps){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=name;dd.textContent=value;diagram.append(dt,dd)}
  box.replaceChildren(title,diagram);
}
