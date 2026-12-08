// One liquid-to-liquid CDU serves a representative direct-to-chip row.
// Offsets below are relative to the corresponding selectable component.
const port = (offset,dir,role,medium='heat') => ({offset,dir,role,medium});
const up=[0,1,0], down=[0,-1,0], east=[1,0,0], west=[-1,0,0], south=[0,0,1];
function node(id,name,parent,pos,distance,what,input,output,ports={}) {
  return {id,name,parent,pos,distance,what,input,output,ports,system:'cooling'};
}
export const nodes = [
  node('plate','GPU cold plate','gpu',[0,1.321,0],.53,
    'The silver interface pad touches the GPU package. Heat conducts into the copper plate and then into liquid moving through tiny channels.',
    'Heat from the GPU and cooled rack-loop liquid.','Warmed coolant returning to the rack manifold.',{
      contact:port([0,-.011,0],down,'in'),return:port([.044,.014,-.04],up,'out'),supply:port([-.044,.014,-.04],up,'in','coolant')
    }),
  node('manifold','Rack manifold','rack',[.28,1.4,-.64],1.6,
    'Two vertical headers distribute coolant among parallel server branches. One supplies cooler liquid; the other collects their warm returns.',
    'Cooled fluid from the distribution unit and warmed fluid from the sled.','Separate supply and return streams.',{
      branch:port([0,-.07,0],west,'in'),return:port([0,.55,0],up,'out'),supply:port([-.08,.55,0],up,'in','coolant')
    }),
  node('exchanger','CDU heat exchanger','campus',[8.6,1,-2],4,
    'Inside this cooling distribution unit, two separate liquids pass on opposite sides of thin metal plates. Heat crosses the metal.',
    'Warm rack-loop liquid and cooler facility-loop liquid.','Cooled rack-loop liquid and warmed facility-loop liquid.',{
      rackReturn:port([-.5,.2,-.25],west,'in'),facilityReturn:port([.5,-.05,.25],east,'out'),
      rackSupply:port([-.5,-.05,-.25],west,'out','coolant'),facilitySupply:port([.5,-.35,.25],east,'in','coolant')
    }),
  node('pump','Facility circulation pump','campus',[9.65,.53,-2.8],2.7,
    'An electric motor turns the pump impeller and drives the facility loop. The pump circulates liquid through the exchanger and dry cooler.',
    'Cooled liquid leaving the outdoor coil and electricity for the motor.','Pressurized liquid returning to the exchanger.'),
  node('rejection','Outdoor dry cooler','campus',[11.1,1.4,0],7,
    'The overhead fans pull outside air through finned coils carrying facility coolant. Warmer air leaves the top of the unit.',
    'Warm facility-loop coolant and outdoor air.','Cooler liquid returning toward the hall, and warmer air leaving the yard.',{
      coilIn:port([-1.07,-.45,-1.7],west,'in'),coilOut:port([-1.07,-.75,-1.7],west,'out','coolant')
    }),
  node('air-handler','CPU row air handler','hall',[5.55,1.2,2.48],4.7,
    'The CPU row uses air. Fans deliver cool air to rack fronts. Hot exhaust returns along a separate aisle and passes over a cooling coil.',
    'Warm air from the exhaust aisle and cool facility-loop liquid.','Cool air for the intake aisle and warmer water for the outdoor cooler.',{
      hot:port([-.57,.44,.92],west,'in'),coil:port([.57,-.1,.4],east,'out')
    }),
  node('return-probe','Rack return temperature','manifold',[.28,1.81,-.64],1.3,
    'This probe measures the liquid leaving the rack. A worked example holds supply temperature at 30 °C and total water flow at 2 kg/s.',
    'Illustrative rack heat load of 42 kW.','Approximately 35 °C return water, about 5 °C warmer than supply.')
];
const warmSledJoint=[.15,1.33,-.575];
const hotTrunk=[[.28,2.95,-.64],[.28,2.95,-2.7],[7.8,2.95,-2.7],[7.8,1.2,-2.7],[7.8,1.2,-2.25]];
const coldTrunk=[[.2,2.7,-.64],[.2,2.7,-2.7],[7.6,2.7,-2.7],[7.6,.95,-2.7],[7.6,.95,-2.25]];
export const edges=[
  {from:'gpu',to:'plate',flow:'heat',fromPort:'heat',toPort:'contact'},
  {from:'plate',to:'manifold',flow:'heat',fromPort:'return',toPort:'branch',via:[[.044,1.35,-.1],[.15,1.35,-.15],warmSledJoint,[.15,1.33,-.64]]},
  {from:'manifold',to:'exchanger',flow:'heat',fromPort:'return',toPort:'rackReturn',via:hotTrunk},
  {from:'exchanger',to:'rejection',flow:'heat',fromPort:'facilityReturn',toPort:'coilIn',via:[[9.46,.95,-1.75],[9.46,.95,-1.7]]},
  {from:'cpu-rack',to:'air-handler',flow:'heat',via:[[-2.2,1.64,3.4],[4.98,1.64,3.4]],toPort:'hot'},
  {from:'air-handler',to:'rejection',flow:'heat',fromPort:'coil',toPort:'coilIn',via:[[6.5,1.1,2.88],[6.5,2.95,2.88],[6.5,2.95,-2.7],[7.8,2.95,-2.7],[7.8,1,-2.7],[8.6,1,-2.7],[8.6,1,-1.7],[9.46,.95,-1.7]]}
];
// Quasi-steady snapshots use Q = mass flow × specific heat × temperature rise.
// The short exercise holds water flow and supply temperature constant.
export const activity = [
 {id:'return-probe',title:'Predict the return temperature',text:'At 42 kW of rack heat, 30 °C water enters at 2 kg/s and returns at about 35 °C. Predict the return temperature if the heat load doubles and flow stays fixed.'},
 {id:'plate',title:'Double the heat load',text:'The rack now transfers 84 kW to the same water flow. Once conditions settle, the liquid picks up about 10 °C and returns at 40 °C.'},
 {id:'exchanger',title:'Read the heat balance',text:'84 kJ/s ÷ (2 kg/s × 4.18 kJ/kg/°C) ≈ 10 °C. The exchanger must pass that heat to the separate facility loop to maintain the assumed 30 °C supply.'},
 {id:'rejection',title:'Follow the heat outdoors',text:'The fans draw outdoor air across the facility-loop coils. Warmer air carries heat away. These illustrative steady states assume the plant can reject the load.'}
];
export function build(T,root,{box,cyl,pipe}) {
  const copper=0xd38a5a, cool=0x54aeba, hot=0xcf815d, steel=0x9caab0, slate=0x384f59;
  const plate=(m)=>{m.userData.sled=true;m.userData.plate=true;return m};
  box('plate',[0,1.311,0],[.12,.002,.122],0xb1b5b3).userData.sled=true;
  plate(box('plate',[0,1.315,0],[.12,.006,.122],copper));
  for(const x of [-.058,.058])plate(box('plate',[x,1.321,0],[.004,.008,.122],copper));
  plate(box('plate',[0,1.327,0],[.12,.006,.122],copper)).userData.cap=true;
  for (const x of [-.05,.05]) for (const z of [-.05,.05]) plate(cyl('plate',[x,1.332,z],.005,.004,steel,6)).userData.cap=true;
  for (const [x,jx,color] of [[-.044,.09,cool],[.044,.15,hot]]) {
    plate(cyl('plate',[x,1.334,-.04],.012,.013,0xc8a779,8)).userData.cap=true;
    plate(pipe('plate',[[x,1.335,-.04],[x,1.35,-.1],[jx,1.35,-.15],[jx,1.33,-.575]],.008,color)).userData.cap=true;
    pipe('manifold',[[jx,1.33,-.575],[jx,1.33,-.64],[color===cool?.2:.28,1.33,-.64]],.008,color);
  }
  for(const [x,color,upper] of [[.28,hot,2.95],[.2,cool,2.7]]) {
    cyl('manifold',[x,1.12,-.64],.024,1.66,color,10);
    for(const y of [.48,.75,1,1.33,1.65]) {
      box('manifold',[x,y,-.61],[.06,.029,.08],steel);
    }
    const route=color===hot?hotTrunk:coldTrunk,finish=color===hot?1.2:.95;
    pipe('manifold',[[x,1.95,-.64],...route,[8.1,finish,-2.25]],.045,color);
  }
  box('return-probe',[.28,1.81,-.59],[.11,.073,.053],slate);
  box('return-probe',[.28,1.813,-.561],[.072,.036,.006],0x81d8bf);
  for(const x of [1.4,3.8,6.2]) {
    box('manifold',[x,2.57,-2.7],[.14,.07,.29],steel);
    cyl('manifold',[x,2.78,-2.81],.014,.46,steel,8);
  }
  // An open-front CDU exposes the tightly stacked plates and controller.
  box('exchanger',[8.6,.105,-2],[1.35,.21,1],slate);
  box('exchanger',[8.6,1.49,-2],[1.35,.08,1],steel);
  for(const x of [8.00,9.20])for(const z of [-2.44,-1.56])box('exchanger',[x,.8,z],[.07,1.4,.07],0x829397);
  box('exchanger',[8.95,1.12,-1.68],[.34,.53,.19],steel);
  box('exchanger',[8.95,1.16,-1.58],[.25,.25,.02],0x387a87);
  for(let i=0;i<11;i++)box('exchanger',[8.22+i*.035,.79,-2],[.021,.89,.64],i%2?0xa9cbcd:0x68828b);
  pipe('exchanger',[[9.1,.95,-1.75],[9.46,.95,-1.75],[9.46,.95,-1.7],[10.03,.95,-1.7]],.076,hot);
  pipe('pump',[[10.03,.65,-1.7],[9.87,.65,-1.7],[9.87,.65,-2.8],[9.65,.53,-2.8],[9.26,.53,-2.8],[9.26,.65,-1.75],[9.1,.65,-1.75]],.076,cool);
  box('pump',[9.65,.12,-2.8],[.75,.22,.52],slate);
  const motor=cyl('pump',[9.65,.49,-2.8],.20,.56,0x4c8792,16);
  motor.rotation.z=Math.PI/2;
  for(let i=0;i<5;i++){const m=cyl('pump',[9.48+i*.075,.49,-2.8],.215,.024,steel,14);m.rotation.z=Math.PI/2;}
  const fanPositions=[];
  for(const z of [-1.72,-.56,.60,1.76])for(const x of [10.55,11.67])fanPositions.push([x,z]);
  for(const x of [10.12,12.08]) for(const z of [-2.12,0,2.12])box('rejection',[x,.34,z],[.12,.68,.15],steel);
  box('rejection',[11.1,.62,0],[2.30,.16,4.87],steel);
  box('rejection',[11.1,1.20,0],[2.14,1.14,4.70],0x495d65);
  box('rejection',[11.1,1.80,0],[2.32,.16,4.88],0xa7babd);
  // Repeated louvers, fan blades and grille bars share a draw call per material.
  function batch(id,data,color) {
    const mesh=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({color,roughness:.65,metalness:.26}),data.length);
    const transform=new T.Object3D();
    data.forEach(([p,s,ry=0,rz=0],i)=>{transform.position.fromArray(p);transform.scale.fromArray(s);transform.rotation.set(0,ry,rz);transform.updateMatrix();mesh.setMatrixAt(i,transform.matrix);});
    mesh.userData.id=id;root.add(mesh);
  }
  const fins=[],blades=[],grilles=[];
  for(const x of [10.015,12.185])for(let i=0;i<13;i++)fins.push([[x,.71+.079*i,0],[.055,.03,4.62]]);
  for(const z of [-2.36,2.36])for(let i=0;i<13;i++)fins.push([[11.1,.71+.079*i,z],[2.12,.03,.055]]);
  for(const [x,z] of fanPositions){
    cyl('rejection',[x,1.91,z],.49,.08,slate,20);
    cyl('rejection',[x,1.957,z],.425,.025,0x26373e,20);
    cyl('rejection',[x,1.99,z],.085,.06,0x9badaf,12);
    for(let i=0;i<7;i++){
      const a=i*Math.PI*2/7;
      blades.push([[x+.225*Math.cos(a),1.978,z+.225*Math.sin(a)],[.31,.025,.095],-.27-a,.08]);
    }
    for(let i=-2;i<=2;i++){const offset=.13*i;grilles.push([[x+offset,2.015,z],[.012,.009,2*Math.sqrt(.42**2-offset**2)]]);}
  }
  batch('rejection',fins,0x78949a);batch('rejection',blades,0x84959a);batch('rejection',grilles,0x586d73);
  box('air-handler',[5.55,.98,2.48],[1.14,1.95,2.01],0x7d9198);
  box('air-handler',[5.55,.27,2.48],[1.24,.15,2.12],slate);
  for(const z of [1.7,2.22,2.74,3.24])box('air-handler',[5.55,1.985,z],[1,.035,.43],0xc1cccd);
  for(let n=0;n<10;n++)box('air-handler',[4.97,.59+n*.109,2.48],[.035,.037,1.83],slate);
}
