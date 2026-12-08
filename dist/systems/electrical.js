const port = (offset,dir,role) => ({offset,dir,role});
const normalPorts = (halfWidth) => ({
  in: port([-halfWidth,0,0],[-1,0,0],'in'),
  out: port([halfWidth,0,0],[1,0,0],'out')
});
function device(id,name,parent,pos,distance,what,input,output,ports) {
  return {id,name,parent,pos,distance,what,input,output,ports};
}
export const nodes = [
  device('utility','Grid connection','campus',[-12.6,2.4,-.14],7,'The incoming utility feed is the normal source of electrical power for this example facility.','Electrical energy from the external grid.','A metered incoming feed to the site transformer.',normalPorts(.12)),
  device('xfmr','Service transformer','campus',[-11.9,1,1.1],5,'Magnetically coupled windings step the utility voltage down to the distribution voltage used here. The fins move waste heat into the air.','Grid power at the incoming voltage.','AC power at a lower voltage.',normalPorts(.51)),
  device('switchgear','Transfer switchgear','campus',[-9.65,.85,1.15],4,'Breakers isolate circuits. Transfer equipment selects grid or standby generator once the alternate source is ready.','AC from either the transformer or the standby generator.','One selected AC source for the UPS.',{...normalPorts(.44),standby:port([0,0,-.47],[0,0,-1],'in')}),
  device('ups','UPS and battery bank','campus',[-8.7,.85,-.6],4,'The uninterruptible power supply maintains output during the gap between a utility loss and generator readiness. Stored battery energy buys time.','Incoming AC, or DC from its charged batteries during an interruption.','Conditioned AC to the critical distribution path.',normalPorts(.44)),
  device('generator','Standby generator','campus',[-10.2,.9,-2.36],5,'A standby engine drives an alternator. It needs time to start, reach speed and stabilize before transfer.','Fuel and starting energy.','Alternate AC supply when the transfer switch accepts it.',normalPorts(.8)),
  device('busway','Overhead busway','hall',[-3.4,2.65,-1.38],7,'Insulated conductors carry AC along the row. A tap-off unit takes one branch down to the rack.','Conditioned AC from critical distribution.','A branch circuit feeding the rack PDU.',normalPorts(3.2)),
  device('branch-meter','Branch power meter','busway',[-.2,2.52,-1.34],1.7,'A meter at the tap shows the row branch carrying an illustrative 18 kW. Operators compare this demand with the branch rating as workloads vary.','Current and voltage measurements for the row branch.','A power reading, in kilowatts, for operations staff.',normalPorts(.02)),
  device('rack-pdu','Rack power strip','rack',[-.29,1.3,-.55],1.45,'The rack power distribution unit exposes multiple individually rated outlets along the service side.','AC from the row branch.','AC at the server power supply inlet.',normalPorts(.018))
].map(n=>({...n,system:'power'}));
const link = (from,to,via=[],toPort='in') => ({from,to,flow:'power',fromPort:'out',toPort,via});
export const edges=[
  link('utility','xfmr',[[-12.48,2.4,1.1]]),
  link('xfmr','switchgear',[[-10.75,1,1.1]]),
  link('generator','switchgear',[[-9.4,.9,-1.44],[-9.65,.85,-1.44]],'standby'),
  link('switchgear','ups',[[-9.12,.85,1.15],[-9.12,.85,-.6]]),
  link('ups','busway',[[-7.6,.85,-.6],[-7.6,2.65,-.6],[-7.6,2.65,-1.38]]),
  link('busway','rack-pdu',[[-.2,2.65,-.65],[-.308,2.3,-.55]]),
  link('rack-pdu','psu')
];
export const activity = [
  {title:'Grid supplies the rack',id:'utility',source:'grid',text:'At the start of this illustrative timeline, the utility supplies the load through the transformer, switchgear, UPS and busway. The battery bank is charged.'},
  {title:'Battery bridges the gap',id:'ups',source:'battery',text:'At a simulated utility interruption, battery energy maintains the UPS output while the standby generator starts. Power (kW) is the delivery rate. Stored energy (kWh) limits how long the battery can maintain that rate.'},
  {title:'Generator takes the load',id:'generator',source:'standby',text:'Once generator output stabilizes, transfer switchgear connects the alternate supply to the UPS. The generator supplies the continuing load and the batteries can recharge. Actual timing depends on the installation.'}
];
const colors = {
  pad:0x9b9e91, curb:0xced0c3, ivory:0xcdcfb8, slate:0x445850,
  dark:0x31464b, metal:0x92a6a9, copper:0xb27447, caution:0xf2bc59,
  amber:0xc38c39, glass:0x24464c, lamp:0x75d8ba
};

export function build(T,root,api) {
  const b=api.box, c=api.cyl, p=api.pipe;
  const {pad,curb,ivory,slate,dark,metal,copper,caution,amber,glass,lamp}=colors;
  const boxes = new T.BoxGeometry(1,1,1), rounds = new T.CylinderGeometry(1,1,1,8);
  const materials = new Map(), transform = new T.Object3D();
  function repeated(id,geometry,color,items) {
    if(!materials.has(color)) materials.set(color,new T.MeshStandardMaterial({color,roughness:.65,metalness:.27}));
    const mesh=new T.InstancedMesh(geometry,materials.get(color),items.length);
    items.forEach(([x,y,z,w,h,d],i)=>{
      transform.position.set(x,y,z);
      transform.scale.set(w,h,d);
      transform.updateMatrix();
      mesh.setMatrixAt(i,transform.matrix);
    });
    mesh.userData.id=id;
    root.add(mesh);
  }
  const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));

  // Short steel utility gantry, with three insulators and visible phase leads.
  b('utility',[-12.6,.08,-.14],[.66,.16,2.24],pad);
  for(const z of [-1.04,.76]) {
    b('utility',[-12.6,1.56,z],[.105,3.05,.105],metal);
    b('utility',[-12.6,.22,z],[.31,.28,.31],curb);
  }
  b('utility',[-12.6,3,-.14],[.15,.18,2.22],metal);
  const rings=[];
  for(const z of [-.84,-.14,.56]) {
    c('utility',[-12.6,3.25,z],.05,.44,copper);
    for(let i=0;i<5;i++) rings.push([-12.6,3.1+i*.068,z,.105,.044,.105]);
    p('utility',[[-12.6,3.47,z],[-12.43,3.25,z+.15],[-12.09,2.55,z+.38],[-11.9,2.22,1.1+(z+.14)*.44]],.018,copper);
  }
  repeated('utility',rounds,ivory,rings);

  // Transformer tank, cooling fins, porcelain bushings and inspection cover.
  b('xfmr',[-11.9,.10,1.1],[1.77,.20,1.83],pad);
  b('xfmr',[-11.9,.91,1.1],[1.04,1.38,1.12],slate).userData.cover='windings';
  b('xfmr',[-11.9,1.64,1.1],[1.18,.09,1.26],metal);
  const fins=[];
  for(const side of [-1,1])
    for(let i=0;i<10;i++) fins.push([-11.9+side*.595,.85,.58+i*.115,.20,1.02,.035]);
  repeated('xfmr',boxes,slate,fins);
  for(const z of [.79,1.1,1.41]) {
    c('xfmr',[-11.9,1.95,z],.043,.52,copper);
    for(let j=0;j<4;j++) c('xfmr',[-11.9,1.76+j*.09,z],.09,.042,ivory);
  }
  b('xfmr',[-11.9,1.07,1.678],[.39,.23,.03],caution).userData.cover='windings';

  // Switchboard doors share an enclosure and an insulated cable plinth.
  b('switchgear',[-9.65,.11,1.15],[1.26,.22,1.24],pad);
  const transferStart=root.children.length;
  b('switchgear',[-9.65,.97,1.15],[.94,1.55,.91],metal);
  for(const x of [-9.89,-9.41]) {
    b('switchgear',[x,1.00,1.622],[.435,1.43,.035],slate);
    b('switchgear',[x,1.30,1.65],[.24,.15,.02],glass);
    b('switchgear',[x+.125,.89,1.666],[.035,.13,.025],caution);
  }

  for(const panel of root.children.slice(transferStart))panel.userData.cover='transfer';

  // Weather-housed generator, fuel base, radiator louvers and silenced exhaust.
  b('generator',[-10.2,.09,-2.36],[2.67,.18,1.57],pad);
  b('generator',[-10.2,.31,-2.36],[2.42,.30,1.22],dark);
  const enclosureStart=root.children.length;
  b('generator',[-10.2,.91,-2.36],[2.34,1.12,1.13],amber);
  b('generator',[-10.2,1.50,-2.36],[2.41,.10,1.22],caution);
  b('generator',[-10.85,.94,-1.77],[.78,.85,.025],dark);
  repeated('generator',boxes,metal,seq(9,i=>[-10.85,.58+i*.083,-1.739,.72,.034,.035]));
  for(const x of [-10.11,-9.48]) {
    b('generator',[x,.94,-1.779],[.54,.87,.018],caution);
    b('generator',[x+.18,1.02,-1.759],[.032,.13,.024],dark);
  }
  c('generator',[-10.75,1.75,-2.5],.17,.41,dark);
  c('generator',[-10.75,2.00,-2.5],.085,.15,metal);
  c('generator',[-10.75,2.08,-2.5],.118,.028,dark);

  for(const panel of root.children.slice(enclosureStart))panel.userData.cover='engine';

  // Integrated battery cabinet and UPS maintenance panel.
  b('ups',[-8.75,.10,-.62],[1.43,.20,1.22],pad);
  const cabinetStart=root.children.length;
  b('ups',[-8.72,.97,-.6],[.98,1.65,.82],ivory);
  b('ups',[-8.72,1.83,-.6],[1.06,.08,.91],metal);
  for(const x of [-8.98,-8.47]){
    b('ups',[x,.98,-.172],[.455,1.50,.035],slate);
    b('ups',[x,1.42,-.146],[.27,.14,.025],glass);
    b('ups',[x+.08,1.42,-.126],[.038,.023,.012],lamp);
    repeated('ups',boxes,dark,seq(5,i=>[x,.47+i*.074,-.147,.30,.028,.018]));
  }
  for(const panel of root.children.slice(cabinetStart))panel.userData.cover='battery';
  p('ups',[[-8.22,.6,-.61],[-7.6,.6,-.61],[-7.6,2.65,-.61],[-7.6,2.65,-1.38],[-6.6,2.65,-1.38]],.059,metal);

  // Modular enclosed bus, wall hangers, branch tap and rack-side receptacles.
  b('busway',[-3.4,2.65,-1.38],[6.4,.102,.136],copper);
  repeated('busway',boxes,metal,seq(11,i=>[-6.51+i*.60,2.65,-1.38,.061,.159,.171]));
  for(const x of [-6.38,-3.45,-.64]){
    b('busway',[x,2.90,-1.38],[.025,.49,.025],dark);
    b('busway',[x,3.15,-1.38],[.18,.05,.22],metal);
  }
  b('branch-meter',[-.2,2.53,-1.37],[.23,.20,.20],dark);
  b('branch-meter',[-.2,2.54,-1.258],[.12,.072,.022],lamp);
  p('busway',[[-.2,2.45,-1.37],[-.2,2.21,-.68],[-.29,1.96,-.55]],.016,dark);
  b('rack-pdu',[-.29,1.03,-.55],[.036,1.88,.045],amber);
  repeated('rack-pdu',boxes,dark,seq(13,i=>[-.29,.22+i*.133,-.578,.026,.067,.012]));
}
