const component = (id,name,parent,pos,distance,what,input,output) => ({
  id,name,parent,system:'campus',pos,distance,what,input,output
});

export const nodes = [
  component('campus','Facility campus',null,[0,.5,0],38,
    'The central hall sits between the west electrical yard and the east cooling plant. Fiber arrives from the north. This is one fictional arrangement of these systems.',
    'Electrical energy, incoming data and outside air reach different areas of the site.',
    'The site returns generated tokens to clients and releases heat outdoors.'),
  component('hall','Compute hall','campus',[0,.8,0],17,
    'Two facing rows leave a cold aisle between the rack fronts. The strip behind each row gives technicians access to its connections.',
    'Power, network and cooling connections enter the room.',
    'The hall supplies equipment with a controlled operating environment.'),
  component('containment','Contained cold aisle','hall',[0,1.15,1.3],8,
    'End doors and overhead panels limit mixing between fresh supply air and warmer exhaust. This facility uses a common cold aisle for its two facing rows.',
    'Conditioned air enters the aisle on the intake side of the servers.',
    'Server fans draw intake air through the equipment. Exhaust enters the service aisles.'),
  component('inlet-sensor','Rack inlet sensor','hall',[1.1,1.55,2.01],3.7,
    'A temperature probe samples air at the front of the air-cooled rack. Example reading: 24 °C. Checking the rack inlet reveals local hot spots that a room average could miss.',
    'Air at the intake of the CPU and storage row passes across a sensing element.',
    'A temperature reading with a timestamp goes to the operations console.'),
  component('operations','Operations console','campus',[-5.65,1.05,2.35],6,
    'Operators compare time-stamped readings from rack inlets, meters and cooling equipment. A rising inlet temperature can prompt a closer look at airflow and fan status.',
    'Sensor readings, equipment status, trends and alarms.',
    'An operator can investigate a rack or coordinate maintenance with facilities staff.'),
  component('access-zone','Staff entrance','campus',[-5.55,.9,5],7,
    'A service path and staff entrance keep routine access separate from equipment aisles. The distances shown are chosen for the teaching model.',
    'Authorized personnel arrive from the campus service lane.',
    'Staff enter the operations bay and continue into the hall.'),
  component('fire-system','Fire detection and suppression','hall',[-4.8,2.75,-1.7],5,
    'A detector samples conditions in the hall. A separate sprinkler branch routes water to heat-activated heads. Facilities choose protection systems for their equipment and local requirements.',
    'Smoke reaching the detector signals a possible fire. Each depicted sprinkler head responds locally to sufficient heat.',
    'The detection panel alerts operators. An activated sprinkler can discharge at the affected location.')
];
export const edges = [];

// Batch repeated architectural parts by geometry, color and selectable component.
// This keeps a whole perimeter of mullions or lane markings to one draw call.
export function build(T,root,api) {
  const groups = new Map(), cube = new T.BoxGeometry(1,1,1);
  const canopy = new T.IcosahedronGeometry(1,0), pole = new T.CylinderGeometry(1,1,1,8);
  const stone=0xb6c4c0, shell=0xd4e0dc, frame=0x42545b, trim=0x1e4b54;
  const roof=0xb6caca, glass=0x74a7aa, stripe=0xe6bf60, white=0xe0e4d8;
  function batch(id,coords,size,color,part='',geo=cube,rot=[0,0,0]){
    const key=[id,color,part,geo.uuid].join(':');
    if(!groups.has(key))groups.set(key,{id,color,part,geo,items:[]});
    groups.get(key).items.push([coords,size,rot]);
  }
  const b=(...args)=>batch(...args);
  const post=(id,x,y,z,r,h,c,tag='')=>batch(id,[x,y,z],[r,h,r],c,tag,pole);
  const pane=(id,x,y,z,w,h,d)=>b(id,[x,y,z],[w,h,d],glass);

  // The diorama plinth supports a paved circulation loop, planted verges and
  // separate pads so learners can see the three physical zones from far away.
  b('campus',[0,-.55,0],[29.5,.7,16.3],0x384e54); 
  b('campus',[0,-.20,0],[29.25,.12,16.05],0x9ca99c);
  b('campus',[0,-.114,5.9],[28.1,.07,2.5],0x536165);
  b('campus',[0,-.115,-6],[27.5,.07,1.55],0x667273);
  for(const x of [-13.45,13.45]) b('campus',[x,-.12,-.1],[1,.08,12.7],0x667273);
  for(const x of [-10.45,10.45]) b('campus',[x,-.087,0],[5.3,.12,8.05],0xb8bcad);
  b('campus',[0,-.06,0],[14.4,.1,8.4],0x637b7b);
  b('hall',[0,-.026,0],[14,.052,8],stone);
  for(let x=-13;x<=13;x+=1.65)b('campus',[x,-.071,5.9],[.74,.01,.055],white);
  for(let x=-12;x<=12;x+=1.5)b('campus',[x,-.072,-6],[.51,.01,.045],white);
  for(const z of [4.62,7.19,-5.15,-6.8])b('campus',[0,-.076,z],[27.4,.1,.09],0xc8cdba);
  for(let i=0;i<8;i++)b('access-zone',[-5.55,-.066,4.87+i*.3],[1.08,.014,.13],white);
  for(let j=0;j<4;j++)b('campus',[7+j*1.35,-.061,4.98],[.04,.024,.62],white);
  // Trees are faceted, varied and confined to the landscape strip.
  for(const [x,z,s] of [[-12.5,7.6,.6],[-8.3,7.55,.55],[4.4,7.58,.65],[9,7.63,.69],[12.5,7.5,.6],[-11.3,-7.4,.54],[-5.7,-7.37,.68],[2,-7.4,.58],[7.5,-7.45,.64],[12.7,-7.37,.54]]){
    post('campus',x,.18,z,.085,.73,0x806950);
    batch('campus',[x,.6+s*.4,z],[s*.76,s*1.05,s*.76],0x547b65,'',canopy,[.05,x,.19]);
    batch('campus',[x+.16,.82+s*.4,z-.03],[s*.53,s*.82,s*.58],0x729373,'',canopy,[.08,z,0]);
  }

  // Elevated columns and spine remain when the panels are peeled away.
  for(let i=0;i<9;i++){
    const x=-6.88+i*1.72;
    for(const z of [-3.93,3.93]){
      b('hall',[x,1.63,z],[.12,3.26,.15],trim);
      b('hall',[x,.085,z],[.32,.17,.31],frame);
    }
    b('hall',[x,3.29,0],[.105,.18,7.89],trim,'roof');
    b('hall',[x,3.37,0],[.19,.04,7.89],stone,'roof');
  }
  for(const z of [-3.98,3.98]){
    b('hall',[0,3.26,z],[14,.22,.16],trim);
    b('hall',[0,.10,z],[14,.2,.1],frame);
  }
  for(const x of [-6.94,6.94])b('hall',[x,3.24,0],[.12,.24,7.96],trim);
  // The north riser (x=-3), west busway (z=-1.38), and eastern pair of
  // coolant lines (z=-2.7) pass through deliberately open wall bays.
  for(let i=0;i<8;i++){
    const x=-6.02+i*1.72;
    for(const z of [-3.98,3.98]){
      if(z<0 && Math.abs(x+3)<1.0)continue;
      if(z>0 && i===0)continue;
      b('hall',[x,.72,z],[1.60,1.30,.10],shell,'wall');
      b('hall',[x,1.99,z],[1.60,1.15,.095],glass,'wall');
      b('hall',[x,2.89,z],[1.60,.53,.105],shell,'wall');
      for(const dx of [-.4,0,.4])b('hall',[x+dx,2,z],[.027,1.18,.12],frame,'wall');
    }
  }
  for(const x of [-6.96,6.96]){
    for(let i=0;i<8;i++){
      const z=-3.48+i*.995;
      if((x<0 && Math.abs(z+1.38)<.65)||(x>0 && Math.abs(z+2.7)<.68))continue;
      b('hall',[x,1.57,z],[.12,3.08,.96],shell,'wall');
      for(let j=0;j<5;j++)b('hall',[x+(x<0?-.078:.078),.5+j*.52,z],[.025,.035,.94],stone,'wall');
    }
  }
  // Standing-seam roof with two clerestory ribbons, shoulder flashing and vents.
  b('hall',[0,3.52,0],[14.35,.20,8.27],roof,'roof');
  for(const z of [-4.16,4.16])b('hall',[0,3.64,z],[14.45,.23,.09],stone,'roof');
  for(const x of [-7.17,7.17])b('hall',[x,3.64,0],[.09,.23,8.34],stone,'roof');
  for(let i=0;i<39;i++)b('hall',[-6.84+i*.36,3.634,0],[.018,.034,8.12],0x859e9f,'roof');
  for(const z of [-2.35,2.35]){
    b('hall',[0,3.7,z],[8.65,.16,.76],frame,'roof');
    for(let i=0;i<11;i++)b('hall',[-3.90+.78*i,3.804,z],[.735,.067,.65],0x81b3b7,'roof');
  }
  for(const x of [4.96,5.94]){
    b('hall',[x,3.87,-.25],[.73,.46,1.25],0xc3cbc5,'roof');
    for(let j=0;j<7;j++)b('hall',[x,4.11,-.74+j*.16],[.60,.028,.065],frame,'roof');
  }
  // Keep the rack bay flush with the slab and preserve slide-out clearance.
  for(const z of [-1.05,1.30,3.45])for(let x=-3.65;x<3.75;x+=.55)
    b('hall',[x,.012,z],[.36,.018,.036],stripe);
  for(const x of [-.36,.36])b('hall',[x,.014,0],[.025,.018,1.2],stripe);
  for(let i=0;i<14;i++)b('hall',[-6.55+i, .003,-2.62],[.018,.006,2.1],0x8e9f9e);
  // The cold aisle has sliding end doors and translucent-looking roof slats.
  for(const x of [-3.91,3.91]){
    for(const z of [.62,1.98])b('containment',[x,1.08,z],[.055,2.16,.06],frame);
    b('containment',[x,2.16,1.30],[.075,.095,1.45],frame);
    for(const z of [.65,1.0])b('containment',[x,1.05,z],[.055,1.95,.32],0x86aaae);
    b('containment',[x,1.08,.85],[.08,.045,.60],white);
  }
  for(const z of [.62,1.98])b('containment',[0,2.17,z],[7.89,.072,.054],frame);
  for(let i=0;i<8;i++)b('containment',[-3.72+i*1.06,2.20,1.3],[.045,.035,1.40],stone);
  // Light strips, fire detection line and sprinkler drops.
  for(const z of [-2.05,2.70])for(const x of [-4.9,-1.7,1.5,4.7]){
    b('hall',[x,3.18,z],[2.65,.09,.11],frame,'roof');
    b('hall',[x,3.122,z],[2.50,.028,.08],0xffefa0,'roof');
  }
  b('fire-system',[-.7,2.86,-1.70],[10.45,.047,.047],0xab5447);
  for(const x of [-4.8,-1.8,1.2,4.2]){
    post('fire-system',x,2.76,-1.70,.022,.18,0xa45b45);
    post('fire-system',x,2.65,-1.70,.065,.037,0xdfb57b);
  }
  post('fire-system',-4.8,2.82,-1.46,.11,.08,white);
  b('inlet-sensor',[1.1,1.55,2.01],[.14,.20,.05],0xf1bf50);
  b('inlet-sensor',[1.1,1.58,1.98],[.09,.055,.014],0x24414c);
  // Human-scale control room beside the main equipment rows.
  b('operations',[-5.67,.022,2.12],[2.24,.04,2.85],0x80969b);
  b('operations',[-6.72,.96,2.12],[.08,1.92,2.8],shell);
  b('operations',[-5.66,.47,.72],[2.15,.94,.085],shell);
  pane('operations',-5.66,1.34,.72,2.15,.80,.055);
  b('operations',[-5.65,.80,1.32],[1.83,.08,.54],frame);
  for(const x of [-6.23,-5.64,-5.05]){
    b('operations',[x,1.13,1.26],[.53,.32,.045],0x223d48);
    b('operations',[x,1.13,1.287],[.48,.267,.015],0x70c2b9);
    for(let j=0;j<3;j++)b('operations',[x-.06,1.20-j*.065,1.298],[.28-j*.04,.018,.009],0xc8ebe0);
  }
  post('operations',-5.65,.32,1.85,.055,.55,frame);
  b('operations',[-5.65,.57,1.85],[.45,.09,.43],frame);
  b('operations',[-5.65,.83,2.04],[.43,.47,.08],0x344953);
  for(const x of [-6.15,-4.95]){
    post('access-zone',x,.39,4.54,.085,.8,stripe);
    post('access-zone',x,.63,4.54,.088,.10,frame);
  }
  b('access-zone',[-5.55,.98,3.985],[1.22,1.96,.07],trim,'wall');
  b('access-zone',[-5.55,1.38,4.029],[.92,.68,.027],glass,'wall');
  b('access-zone',[-5.07,.92,4.08],[.035,.26,.055],white,'wall');
  b('access-zone',[-5.55,2.20,4.22],[1.9,.13,.69],stone);
  b('access-zone',[-5.55,.012,4.32],[1.7,.06,.65],stone);
  // A 1.73 m technician beside the operations room gives the model scale.
  for(const x of [-4.78,-4.64])b('operations',[x,.42,2.42],[.12,.83,.14],frame);
  b('operations',[-4.71,1.10,2.42],[.34,.54,.20],stripe);
  for(const x of [-4.92,-4.50])b('operations',[x,1.04,2.42],[.10,.47,.12],stripe);
  post('operations',-4.71,1.52,2.42,.12,.25,0xc79973);
  post('operations',-4.71,1.673,2.42,.145,.11,white);

  const dummy=new T.Object3D();
  for(const {id,color,part,geo,items} of groups.values()){
    const material=new T.MeshStandardMaterial({color,roughness:.72,metalness:.13});
    const mesh=new T.InstancedMesh(geo,material,items.length);
    items.forEach(([coords,size,rotation],i)=>{
      dummy.position.fromArray(coords); dummy.scale.fromArray(size);
      dummy.rotation.set(...rotation); dummy.updateMatrix();
      mesh.setMatrixAt(i,dummy.matrix);
    });
    mesh.userData.id=id;
    if(part)mesh.userData[part]=true;
    mesh.instanceMatrix.needsUpdate=true;
    mesh.computeBoundingSphere();
    root.add(mesh);
  }
}
