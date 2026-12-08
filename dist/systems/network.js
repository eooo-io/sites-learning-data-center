const anchors = {
  fiber: [-3, .64, -5],
  router: [-3, .83, -3.32],
  balancer: [-3, 1.18, -3.32],
  'service-leaf': [-3, 1.42, -3.32],
  spine: [-3, 1.59, -3.32],
  leaf: [0, 1.94, -.51]
};
function equipment(id, name, parent, what, input, output) {
  return { id, name, parent, system:'network', pos:anchors[id], distance:id==='fiber'?5:2.5,
    what, input, output, ports:{
      in:{offset:[0,0,0], dir:[0,0,-1],role:'in'},
      out:{offset:[0,0,0], dir:[0,0,1],role:'out'}
    }};
}
export const nodes = [
  equipment('fiber','Carrier fiber handoff','campus','Optical fibers bring a client request onto the campus.','Light pulses carrying packets from a carrier.','A connection to the edge router.'),
  equipment('router','Edge router','hall','The router forwards packets between the carrier and the facility network.','Packets arriving over the carrier link.','Traffic forwarded toward the inference service.'),
  equipment('balancer','Serving gateway','hall','A load balancer directs work to an available inference worker. The separate appliance shown here represents this logical service.','An inference request containing a prompt.','A request assigned to the warm worker on the selected server.'),
  equipment('service-leaf','Service-side leaf','hall','This switch collects traffic from the serving gateway and sends it up into the fabric. Choose the top-of-rack leaf to see where the packet comes back down.','A request assigned to the warm worker.','An uplink to a spine switch.'),
  equipment('spine','Fabric spine','hall','A spine connects leaf switches so traffic can cross between racks. This route starts at a service-side leaf inside the gateway cabinet.','Traffic from the gateway’s service-side leaf.','A path across the fabric to the worker rack.'),
  equipment('leaf','Top-of-rack leaf','rack','The rack switch delivers the request to the server through its network interface.','Traffic from a spine uplink.','Packets addressed to the server NIC.')
];
function link(from,to,via=[]) { return {from,to,flow:'data',fromPort:'out',toPort:'in',via}; }
export const edges = [
  link('fiber','router',[[-3,.64,-4.05],[-3,.83,-4.05]]),
  link('router','balancer'),link('balancer','service-leaf'),link('service-leaf','spine'),
  link('spine','leaf',[[-3,1.59,-3.02],[-3.28,1.59,-2.95],[-3.28,2.52,-2.95],[-3.28,2.52,-1],[0,2.52,-1],[0,1.94,-1]]),
  link('leaf','nic',[[.22,1.94,-.68],[.22,1.3,-.68]])
];
export const activity = [
  {id:'fiber',title:'Request arrives',text:'A client sends a prompt to the inference service.'},
  {id:'balancer',title:'Assign a worker',text:'The gateway selects the worker running on the highlighted server. Its model weights are already in memory.'},
  {id:'leaf',title:'Cross the fabric',text:'The service leaf, spine and worker leaf carry the request to the server NIC. If a model spans devices, separate accelerator messages exchange intermediate values during a forward pass.'},
  {id:'gpu',title:'Process the prompt',text:'The GPU processes the prompt and builds a context cache, often called a KV cache.'},
  {id:'server',title:'First token',text:'The serving software samples the next token from the forecast and can begin returning output.'},
  {id:'gpu',title:'Decode again',text:'The model uses its cached context and latest token to forecast another token.'},
  {id:'fiber',direction:'return',title:'Stream the response',text:'Output chunks travel from the server through the network to the client while decoding continues.'}
];
/**
 * Deterministic FIFO teaching model. One worker, equal-size requests, no
 * continuous batching. Follow every arrival in [0, 10s) until service starts.
 */
export function simulate(rate) {
  const capacity = 4;
  const windowSeconds = 10;
  if (!Number.isInteger(rate) || rate < 1 || rate > 8) {
    throw new RangeError('Choose an integer arrival rate between 1 and 8 requests per second.');
  }
  const requests = rate * windowSeconds;
  const serviceMs = 1000 / capacity;
  let nextFreeMs = 0, totalDelayMs = 0, maxDelayMs = 0;
  for (let i=0; i<requests; i++) {
    const arrivalMs = i * 1000 / rate;
    const startMs = Math.max(arrivalMs, nextFreeMs);
    const delayMs = startMs - arrivalMs;
    totalDelayMs += delayMs;
    maxDelayMs = Math.max(delayMs, maxDelayMs);
    nextFreeMs = startMs + serviceMs;
  }
  return {rate,capacity,meanDelayMs:totalDelayMs / requests,maxDelayMs,windowSeconds,requests};
}

const ink = 0x182b3a, steel = 0x758993, silver = 0xb9c9c8;
const teal = 0x258693, fiberColor = 0x48bfbb, indicator = 0xc3eb9e;

// Small repeated ports, link LEDs and cooling slots share draw calls.
function repeats(T,root,id,size,color,points) {
  if (!points.length) return;
  const geometry = new T.BoxGeometry(...size);
  const material = new T.MeshStandardMaterial({color,roughness:.65,metalness:.22});
  const mesh = new T.InstancedMesh(geometry,material,points.length);
  const transform = new T.Matrix4();
  points.forEach(([x,y,z],i) => mesh.setMatrixAt(i,transform.makeTranslation(x,y,z)));
  mesh.instanceMatrix.needsUpdate = true;
  mesh.userData.id=id;
  root.add(mesh);
}

export function build(T,root,api) {
  const {box,pipe}=api;
  // Carrier termination pedestal, weather hood, duplex bay and marker.
  box('fiber',[-3,.07,-5],[1.08,.14,.72],steel);
  box('fiber',[-3,.69,-5],[.82,1.12,.43],silver);
  box('fiber',[-3,.69,-4.77],[.73,1.03,.026],teal);
  box('fiber',[-3.14,.86,-4.746],[.31,.15,.025],ink);
  box('fiber',[-2.8,.66,-4.734],[.026,.19,.035],silver);
  box('fiber',[-3,1.29,-5],[.91,.094,.54],steel);
  repeats(T,root,'fiber',[.3,.018,.02],ink,Array.from({length:5},(_,i)=>[-3.14,.28+i*.045,-4.747]));
  pipe('fiber',[[-3,.64,-4.74],[-3,.64,-3.85],[-3,.83,-3.58]],.032,fiberColor);

  // Exposed telecom frame. Front service faces are directed toward +Z.
  box('router',[-3,.055,-3.32],[.77,.11,.73],ink);
  for(const x of [-3.35,-2.65]) for(const z of [-3.63,-3.01])
    box('router',[x,1.02,z],[.034,2.0,.034],steel);
  box('spine',[-3,2.025,-3.32],[.76,.05,.71],steel);
  box('router',[-3,1.02,-3.63],[.67,1.92,.025],ink);
  function face(id,width,height,depth,zFace,direction=1) {
    const [x,y]=anchors[id];
    box(id,[x,y,zFace-direction*depth*.5],[width,height,depth],ink);
    box(id,[x,y,zFace],[width,height*.87,.013],id==='balancer'?steel:teal);
    const ports=[],leds=[];
    for (let i=0;i<8;i++){
      const px=x-width*.34+i*(width*.097);
      ports.push([px,y,zFace+direction*.012]);
      leds.push([px,y+height*.31,zFace+direction*.013]);
    }
    repeats(T,root,id,[width*.072,height*.40,.009],0x10232e,ports);
    repeats(T,root,id,[width*.032,height*.09,.009],indicator,leds);
  }
  face('router',.64,.13,.54,-3.025);
  face('balancer',.64,.15,.54,-3.025);
  face('service-leaf',.64,.09,.54,-3.025);
  face('spine',.64,.11,.54,-3.025);
  face('leaf',.55,.069,.25,-.53,-1);

  // Physical overhead bundle and crossbars. The selectable overlay uses
  // the same corridor and remains legible over the more subdued cabling.
  const path = [[-3,1.59,-3.02],[-3.28,1.59,-2.95],[-3.28,2.52,-2.95],[-3.28,2.52,-1],[0,2.52,-1],[0,1.94,-1],[0,1.94,-.55]];
  pipe('spine',path,.024,teal);
  const rail=[[-3.28,2.47,-2.95],[-3.28,2.47,-1],[0,2.47,-1]];
  for(const side of [-.115,.115]) pipe('spine',rail.map(([x,y,z])=>[x+side,y,z+side]),.018,steel);
  repeats(T,root,'spine',[.035,.035,.28],steel,Array.from({length:12},(_,i)=>[-3.27+i*.285,2.455,-1]));
  repeats(T,root,'spine',[.28,.035,.035],steel,Array.from({length:7},(_,i)=>[-3.28,2.455,-2.94+i*.285]));
  for(const side of [-1,1]) pipe('leaf',[[side*.20,1.94,-.55],[side*.20,1.92,-.66],[side*.22,1.40,-.66],[.22,1.30,-.60],[.22,1.3,-.48]],.009,side===1?teal:steel);
}
