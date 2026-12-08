const port=(offset,dir,role)=>({offset,dir,role});
const endpoints={in:port([0,0,0],[0,0,-1],'in'),out:port([0,0,0],[0,0,1],'out')};
function component(id,name,parent,pos,distance,what,input,output,ports=endpoints) {
  return {id,name,parent,pos,distance,what,input,output,ports,system:'compute'};
}
export const nodes=[
  component('rack','Inference rack','hall',[0,1.05,0],4,'A floor-standing cabinet aligns the removable servers and their shared services.','Network, power and coolant arrive at the rear.','Short connections serve the equipment in each bay.'),
  component('server','Inference server','rack',[0,1.26,0],1.6,'One removable sled hosts the worker serving this request.','A NIC receives the request. Power supplies feed the electronics.','The worker sends its generated tokens back toward the client.'),
  component('gpu','GPU accelerator','server',[0,1.3,0],.57,'The accelerator executes the model’s forward pass in parallel.','Resident model weights, activations and electrical power.','Next-token scores and heat transferred through its cold plate.',{...endpoints,heat:port([0,.01,0],[0,1,0],'out')}),
  component('nic','Network interface','server',[.22,1.3,-.48],.7,'This network adapter connects the worker to its rack switch.','Request packets from the network.','Request data delivered to the worker.'),
  component('psu','Server power supply','server',[-.22,1.3,-.48],.72,'The server supply converts the rack feed into regulated DC power.','AC power from the rack distribution unit.','DC power for the computing electronics.')
];
nodes.push(
  component('cluster','GPU cluster','hall',[-2.2,1.05,0],7,'These peer racks give the scheduler additional GPU workers. This tour sends its request to the open rack.','Assigned batches of inference requests and model snapshots.','Independent responses or intermediate results exchanged between devices.'),
  component('cpu-rack','CPU compute row','hall',[-2.2,1.05,2.6],5,'General-purpose servers handle application logic, preprocessing and services around the accelerator workers.','Application jobs and data. Cool air enters at the aisle-facing grille.','Processed data and warm exhaust at the opposite face.'),
  component('storage','Model storage','hall',[2.2,1.05,2.6],4,'Storage servers keep durable copies of versioned model weights. A worker loads its chosen version at startup.','Model files and checkpoints written by the model owner.','A copy of the weights travels over the fabric to the new worker.'),
  component('host-cpu','Host CPU','server',[-.14,1.28,.33],.6,'The host processor runs the serving process, prepares requests, and dispatches operations to the accelerator.','Request metadata and scheduled work from the serving runtime.','Work descriptors and commands for the accelerator.'),
  component('dimm','Host memory','server',[.09,1.28,.36],.53,'DIMMs provide the host CPU with working memory for software and buffered data.','Program code, temporary state and I/O buffers.','Low-latency access to host-side working data.'),
  component('hbm','GPU high-bandwidth memory','gpu',[.075,1.30,0],.46,'Memory stacks beside the GPU die hold the resident weights. This example also keeps each active sequence’s attention keys and values here.','Weights loaded when the worker starts, and cache entries produced as the prompt and new tokens pass through.','Weights and saved context for each forward pass. The model weights stay fixed during inference.'),
  component('fabric-link','Accelerator interconnect','server',[.042,1.281,-.17],.62,'A dedicated link carries intermediate results between accelerators when the model is split across devices. A single-device request can run without this exchange.','Activations and collective communication from a participating accelerator.','Intermediate data delivered to its peer.')
);
export const edges=[
  {from:'nic',to:'gpu',flow:'data',fromPort:'out',toPort:'in'},
  {from:'psu',to:'gpu',flow:'power',fromPort:'out',toPort:'in'}
];
// Repeated mechanical details share geometry and material within a component.
// Static racks and the pulled sled have separate transforms.
export function build(T,root,api) {
  const boxGeo=new T.BoxGeometry(1,1,1);
  const bins=new Map(), mats=new Map(), matrix=new T.Matrix4(), scale=new T.Vector3(), pos=new T.Vector3();
  const identity=new T.Quaternion();
  function part(id,p,s,color,move=false) {
    const key=[id,color,move].join('/');
    if(!bins.has(key)) bins.set(key,{id,color,move,parts:[]});
    bins.get(key).parts.push([p,s]);
  }
  const steel=0x51616d, gun=0x263744, ink=0x142632, shell=0x8c9ca3, mint=0x5af6c9, brass=0xe5ae56;
  function rackBody(id,x,z,front,style,hero=false) {
    const box=(px,y,pz,w,h,d,c)=>part(id,[x+px,y,z+pz*front],[w,h,d],c);
    box(0,.045,0,.65,.09,1.15,gun);
    box(0,2.065,0,.65,.07,1.15,shell);
    for(const sx of [-.309,.309]){
      for(const sz of [-.548,.548])box(sx,1.05,sz,.031,2.02,.04,steel);
      if(!hero)box(sx,1.05,0,.018,1.91,1.04,gun);
      else {
        for(const y of [.13,1.15,1.83])box(sx,y,0,.028,.022,1.07,steel);
      }
    }
    // Removable carriers and their separate handles read from aisle distance.
    for(let i=0;i<10;i++){
      const y=.18+.183*i;
      if(hero&&y>1.10&&y<1.6)continue;
      box(0,y,0,.565,.155,.99,ink);
      box(0,y,.518,.558,.142,.051,style==='storage'?0x566776:0x394954);
      if(style==='storage'){
        for(let j=0;j<4;j++)box(-.199+j*.132,y,.549,.112,.103,.015,gun);
      }else{
        box(0,y+.021,.547,.405,.029,.012,ink);
        box(0,y-.029,.547,.405,.015,.012,ink);
      }
      box(-.244,y,.553,.027,.073,.023,shell);
      box(.237,y+.03,.551,.012,.014,.016,i%4===0?brass:mint);
    }
    // Colored rack-cap asset stripe, repeated at the service side.
    box(0,2.05,.566,.49,.032,.016,style==='storage'?brass:style==='cpu'?0x70b6d6:mint);
    if(!hero)box(0,1.05,-.536,.548,1.87,.033,steel);
  }
  const centers=[-3.3,-2.2,-1.1,0,1.1,2.2,3.3];
  for(const x of centers) {
    rackBody(x===0?'rack':'cluster',x,0,1,'gpu',x===0);
    rackBody(x>0?'storage':'cpu-rack',x,2.6,-1,x>0?'storage':'cpu');
  }

  const sled=(id,p,s,c)=>part(id,p,s,c,true);
  sled('server',[0,1.214,0],[.576,.032,1.054],shell);
  for(const x of [-.281,.281]){
    sled('server',[x,1.242,0],[.014,.06,1.044],steel);
    sled('server',[x*.9,1.249,.544],[.026,.061,.041],brass);
  }
  sled('server',[0,1.25,.515],[.568,.098,.032],gun);
  for(let i=0;i<14;i++)sled('server',[-.182+i*.028,1.251,.533],[.012,.052,.007],ink);
  sled('server',[0,1.243,0],[.532,.018,.96],0x246256);
  for(const x of [-.24,.24]) for(const z of [-.4,-.17,.12,.43])
    sled('server',[x,1.258,z],[.014,.012,.014],brass);

  // The hero package's top lands at y=1.310; cooling owns the contact and cold plate.
  sled('gpu',[0,1.272,0],[.218,.026,.186],0x244d57);
  sled('gpu',[0,1.30,0],[.105,.02,.113],0x666a8e);
  for(const side of [-1,1]) for(const z of [-.044,0,.044])
    sled('hbm',[side*.075,1.300,z],[.031,.017,.031],0xb8a5e3);
  sled('fabric-link',[.042,1.269,-.173],[.15,.016,.147],0x4c6682);
  for(const x of [.021,.038,.055,.072])
    sled('fabric-link',[x,1.283,-.175],[.007,.008,.158],brass);
  sled('fabric-link',[.04,1.274,-.30],[.18,.027,.145],0x355e67);
  sled('fabric-link',[.04,1.294,-.30],[.121,.012,.102],0x86929a);

  sled('host-cpu',[-.14,1.27,.33],[.14,.033,.135],0x9ca4b0);
  for(let j=0;j<9;j++)
    sled('host-cpu',[-.19+j*.0125,1.298,.33],[.005,.046,.112],shell);
  for(let j=0;j<5;j++){
    const x=.025+j*.03;
    sled('dimm',[x,1.272,.36],[.01,.066,.15],0x277452);
    for(let k=0;k<4;k++)
      sled('dimm',[x+.006,1.282,.313+.03*k],[.004,.026,.022],ink);
  }
  sled('psu',[-.204,1.276,-.411],[.141,.089,.215],shell);
  sled('psu',[-.22,1.3,-.48],[.076,.05,.083],gun);
  sled('nic',[.197,1.276,-.41],[.111,.05,.187],0x348e78);
  sled('nic',[.22,1.3,-.48],[.078,.04,.078],shell);
  for(const x of [.2,.235])sled('nic',[x,1.3,-.522],[.025,.023,.013],ink);
  for(const z of [.02,.14,.23]) {
    sled('server',[-.19,1.255,z],[.028,.018,.034],ink);
    sled('server',[.20,1.255,z],[.034,.021,.033],ink);
  }
  for(const {id,color,parts,move} of bins.values()) {
    const mount=()=>{
    if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,roughness:.55,metalness:.34}));
    const batch=new T.InstancedMesh(boxGeo,mats.get(color),parts.length);
    batch.name=id;batch.userData.id=id;
    if(move)batch.userData.sled=true;
    parts.forEach(([p,s],i)=>batch.setMatrixAt(i,matrix.compose(pos.fromArray(p),identity,scale.fromArray(s))));
    batch.computeBoundingSphere();
    if(id==='psu')batch.userData.cover='supply';
    root.add(batch);
    };
    if(move && api.detail)api.detail(mount);else mount();
  }
}
