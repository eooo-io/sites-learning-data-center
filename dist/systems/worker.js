export const nodes=[
 {id:'peer-gpu',name:'Peer GPU · stage B',parent:'server',system:'compute',pos:[.04,1.294,-.30],distance:.57,what:'A second accelerator on the sled hosts the later layers in the split-model example.',input:'Intermediate activations from GPU A and its own resident weights.',output:'The final stage produces next-token scores.'},
 {id:'plant-control',name:'Cooling controller',parent:'exchanger',system:'cooling',pos:[8.95,1.17,-1.55],distance:1.55,what:'A controller reads a temperature sensor and sends a speed command to the dry cooler in this example.',input:'Measured temperature and a target.',output:'Fan-speed command to the outdoor unit.'}
];
const path=(flow,ids)=>ids.slice(1).map((id,i)=>({from:ids[i],to:id,flow}));
export const edges=[
 ...path('model',['storage','leaf','nic','dimm','hbm']),
 ...path('peer',['gpu','fabric-link','peer-gpu']),
 ...path('control',['return-probe','plant-control','rejection'])
];
edges[0].via=[[2.2,2.52,2.6],[2.2,2.52,-1],[0,2.52,-1]];
export function build(T,root,{box,detail}){
 detail(()=>{
   const drive=new T.Group();drive.position.set(2.2,1.10,1.83);drive.userData.study='ssd';drive.userData.id='storage';drive.visible=false;root.add(drive);
   const cube=new T.BoxGeometry(),mats=new Map();
   function slab(p,size,color){
     if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,roughness:.58,metalness:.22}));
     const m=new T.Mesh(cube,mats.get(color));m.scale.fromArray(size);m.position.fromArray(p);m.userData.id='storage';drive.add(m);
   }
   slab([0,0,0],[.23,.012,.33],0x758890);
   slab([0,.012,0],[.205,.008,.30],0x27645b);
   for(const x of [-.055,.055])for(const z of [-.095,-.038,.019])slab([x,.024,z],[.073,.016,.044],0x26373e);
   slab([-.025,.026,.094],[.063,.018,.052],0x63767d);
   for(let i=0;i<15;i++)slab([-.075+i*.01,.018,.146],[.006,.003,.023],0xc8ad6b);
   for(const x of [-.11,.11])slab([x,.019,0],[.009,.045,.32],0x9eaeb0);
   slab([-.26,.084,.024],[.228,.009,.32],0x91a3a7);
 });

 box('plant-control',[8.95,1.17,-1.545],[.27,.20,.048],0x293f47);
 box('plant-control',[8.95,1.19,-1.514],[.20,.105,.012],0x81bfa9);
 for(let i=0;i<5;i++)box('plant-control',[8.885+.031*i,1.11,-1.515],[.016,.016,.012],i<3?0xabce8b:0x586783);
 for(const x of [-.035,.112])for(let i=0;i<3;i++)
   box('peer-gpu',[x,1.295,-.345+i*.04],[.024,.016,.027],0xb8a5e3).userData.sled=true;
}
