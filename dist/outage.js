// Fixed teaching clock: detection, placement, loading and admission are separate events.
export const outageWalk = [
  {id:'rack', title:'Lose one server', text:'Two servers in Rack A each hold a complete copy of the model. One is writing an answer. Predict what happens to that answer and to the next visitor if its server stops.'},
  {id:'rack', title:'Lose the whole rack', text:'Keep both warm copies in Rack A. This time take the entire rack offline. Rack B has power and free GPUs. What will the next visitor have to wait for?'},
  {id:'rack', title:'Move a copy and replay', text:'One complete copy is now warm in each rack. Take Rack A offline again. Predict which visitor benefits from moving the second copy.'}
].map(s=>({...s,focus:[-1.08,1.08,0],distance:6,dir:[.18,.54,1.9]}));
export const splitFailureWalk = [{id:'gpu',title:'Lose the second GPU',text:'Here the GPUs hold consecutive groups of layers in one model. Disable GPU B and try to finish a token using the activation GPU A produced.',focus:[.02,1.30,.65],distance:.7,dir:[.3,1.25,1.2]}];

export function newRun(run){
  return {run,time:null,loaded:run===2?8:0,backlog:0,arrivals:2,served:0,retried:false,retryPosition:0};
}
export function readyWorker(s){
  if(s.time===null||s.time<2)return '';
  if(s.run===0)return 'A2';
  if(s.run===2||s.time>=7)return 'B1';
  return '';
}
export function interrupt(s){
  if(s.time===null){s.time=0;s.backlog=1}
}
export function advance(s,seconds=1){
  if(s.time===null)return;
  for(let i=0;i<seconds;i++){
    s.time++;
    if(s.run===1 && s.time>2)s.loaded=Math.min(8,s.loaded+2);
    // The first queued prompt is the second visitor. Extra arrivals start after failover.
    const extra=s.run===2&&s.time>2?s.arrivals:0;
    s.backlog+=extra;
    if(readyWorker(s)){
      const completed=Math.min(4,s.backlog);
      s.backlog-=completed;s.served+=completed;
      if(s.retryPosition){
        s.retryPosition=Math.max(0,s.retryPosition-completed);
        if(!s.retryPosition)s.retried=true;
      }
    }
  }
}
export function nextEvent(s){
  if(s.time<2)return 2-s.time;
  if(s.run===1&&s.time<7)return s.time<6?1:7-s.time;
  return 1;
}
export function gateway(s){
  if(s.time===null)return s.run===2?'A1 and B1 ready':'A1 and A2 ready';
  if(s.time<2)return 'Still lists A1 · check pending';
  const w=readyWorker(s);
  return w?'Routes new work to '+w:'No ready copy · holding requests';
}
export function rackStatus(s){
  const failed=s.time!==null;
  const a=failed?(s.run===0?'A1 offline · A2 warm':'Offline'):(s.run===2?'A1 warm':'A1 + A2 warm');
  let b='Spare · model absent';
  if(s.run===2||s.run===1&&s.time>=7)b='B1 warm';
  else if(s.run===1&&s.time!==null&&s.time>=2)b=s.loaded===8?'8 GiB · checking readiness':s.loaded+' / 8 GiB loading';
  return {a,b};
}

export function retry(s){
  if(!readyWorker(s)||s.retried||s.retryPosition)return;
  s.retryPosition=++s.backlog;
  advance(s,1);
}
