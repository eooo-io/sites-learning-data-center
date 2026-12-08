// Service-side fittings use the same meter frame and equipment IDs as the graph.
export function buildDetails(T, root, api) {
  const materials={
    steel:[0x8c9fa1,.37,.66], graphite:[0x27343b,.72,.24], rubber:[0x29302f,.92,.02],
    brass:[0xc3a162,.37,.64], fiber:[0x48baa4,.46,.08], warm:[0xc67950,.8,.05],
    cold:[0x498899,.78,.06], copper:[0xd2956b,.35,.72], pcb:[0x256459,.64,.1], ceramic:[0xe6d7ab,.72,.03]
  };
  const mats=Object.fromEntries(Object.entries(materials).map(([k,[color,roughness,metalness]])=>[k,new T.MeshStandardMaterial({color,roughness,metalness})]));
  const unit=new T.BoxGeometry(),cylinder=new T.CylinderGeometry(1,1,1,10);
  const batches=new Map();
  function batch(id,type,geo,p,size,rotation=[0,0,0],motion=''){
    const key=[id,type,geo.uuid,motion].join('/');if(!batches.has(key))batches.set(key,{id,type,geo,motion,parts:[]});
    const o=new T.Object3D();o.position.fromArray(p);o.scale.fromArray(size);o.rotation.set(...rotation);o.updateMatrix();batches.get(key).parts.push(o.matrix);
  }
  const box=(...args)=>{const [id,type,...rest]=args;batch(id,type,unit,...rest)};
  const pin=(id,type,p,r,h,rot,motion)=>batch(id,type,cylinder,p,[r,h,r],rot,motion);
  function cable(id,type,points,r){
    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),false,'centripetal');
    const mesh=new T.Mesh(new T.TubeGeometry(curve,24,r,7,false),mats[type]);mesh.userData.id=id;mesh.userData.fine=true;root.add(mesh);
  }
  const door=new T.Group();door.userData.door=true;door.position.set(-.303,0,.588);root.add(door);
  for(const x of [0,.604])box('rack','graphite',[x,1.05,0],[.021,2.01,.028],undefined,'door');
  for(const y of [.05,2.05])box('rack','graphite',[.302,y,0],[.61,.034,.028],undefined,'door');
  for(let i=1;i<=27;i++)box('rack','steel',[i*.021,1.05,0],[.0035,1.96,.004],undefined,'door');
  for(let i=1;i<=68;i++)box('rack','graphite',[.302,.05+i*.029,0],[.59,.004,.006],undefined,'door');
  box('rack','steel',[.574,1.08,.025],[.019,.15,.035],undefined,'door');
  for(const y of [.29,1.05,1.81])pin('rack','steel',[0,y,0],.014,.09,undefined,'door');
  // Engraved seven-segment rack-unit markers are geometry in both renderers.
  const digits=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg'];
  const seg={a:[0,1],b:[1,.5],c:[1,-.5],d:[0,-1],e:[-1,-.5],f:[-1,.5],g:[0,0]};
  for(let u=1;u<=42;u++){const y=.10+(u-1)*.04445;
    box('rack','steel',[-.285,y,-.572],[.022,.003,.006]);
    if(u%4!==0)continue;
    [...String(u)].forEach((num,j)=>{for(const ch of digits[+num]){
      const [x,h]=seg[ch];box('rack','ceramic',[-.258-j*.014+x*.004,y+h*.008,-.576],[x?.002:.009,x?.007:.002,.002])
    }});
  }
  // Rear service cartridges. Alternating vents, retention latches and duplex jacks.
  for(let row=0;row<10;row++){
    const y=.18+row*.183;
    if(y>1.10&&y<1.6)continue;
    box('rack','steel',[0,y,-.523],[.55,.14,.035]);
    for(const x of [-.14,.005]){
      box('rack','graphite',[x,y,-.548],[.124,.095,.025]);
      for(let v=-3;v<=3;v++)box('rack','steel',[x+v*.013,y,-.562],[.002,.066,.002]);
    }
    for(const x of [.142,.183])box('rack','graphite',[x,y,-.557],[.031,.023,.032]);
    box('rack','brass',[.24,y,-.555],[.017,.082,.021]);
  }
  for(let j=0;j<7;j++){
    const y=.28+j*.21;
    box('rack-pdu','graphite',[-.267,y,-.58],[.071,.074,.044]);
    box('rack-pdu','brass',[-.267,y+.024,-.606],[.034,.009,.006]);
    cable('rack-pdu','rubber',[[-.267,y,-.6],[-.26,y-.04,-.69],[-.14,y-.065,-.72],[-.13,y+.015,-.635],[-.15,y+.021,-.51]],.012);
    const x=-.13+.035*j;
    box('leaf','steel',[x,1.936,-.696],[.028,.018,.045]);
    cable('leaf','fiber',[[x,1.936,-.715],[x,1.90,-.765],[.16+j*.009,1.81,-.77],[.19+j*.009,y+.13,-.744],[.19,y+.095,-.56]],.006);
    box('leaf','ceramic',[.19+j*.009,y+.144,-.744],[.018,.034,.015]);
  }
  for(const [x,type] of [[.20,'cold'],[.28,'warm']])for(const y of [.48,.75,1,1.33,1.65]){
    pin('manifold','brass',[x,y,-.683],.033,.074,[Math.PI/2,0,0]);
    pin('manifold',type,[x,y,-.727],.028,.025,[Math.PI/2,0,0]);
    for(let ring=0;ring<4;ring++)pin('manifold','steel',[x,y,-.66-ring*.014],.034,.003,[Math.PI/2,0,0]);
    if(y!==1.33)cable('manifold',type,[[x,y,-.73],[x-.025,y-.03,-.83],[x-.11,y-.09,-.85],[x-.17,y-.1,-.68],[x-.18,y-.08,-.54]],.015);
  }
  box('server','steel',[0,1.374,0],[.57,.013,1.04],undefined,'lid');
  for(let i=0;i<15;i++)for(const z of [-.30,.3])box('server','graphite',[-.204+i*.029,1.382,z],[.009,.003,.19],undefined,'lid');
  for(const x of [-.265,.265])for(const z of [-.49,.49])pin('server','steel',[x,1.387,z],.007,.009,undefined,'lid');
  for(let i=0;i<14;i++){
    box('gpu','brass',[-.12+i*.005,1.256,-.11],[.0014,.001,.18-i*.004],undefined,'sled');
    for(const z of [-.33,.16])box('server',i%3?'graphite':'ceramic',[-.18+i*.023,1.26,z],[.012,.007,.008],undefined,'sled');
  }
  for(let i=0;i<15;i++)box('plate','copper',[-.047+i*.0066,1.320,0],[.0024,.005,.089],undefined,'plate');
  for(const [y,z] of [[2.98,-2.70],[2.72,-2.70]])for(const x of [1.4,3.8,6.2]){
    pin('manifold','steel',[x,y-.03,z],.069,.033,[0,0,Math.PI/2]);
  }
  for(let x=-3;x<=3;x+=.24)box('spine','steel',[x,2.49,-1.02],[.025,.024,.20]);
  for(const z of [-1.12,-.92])box('spine','steel',[0,2.52,z],[6.1,.07,.022]);
  for(const x of [8.14,8.52,8.90])box('exchanger','rubber',[x,.025,-2],[.21,.045,.87]);
  for(const x of [9.47,9.78]){
    pin('pump','steel',[x,.65,-2.8],.12,.035,[0,0,Math.PI/2]);
    for(let i=0;i<6;i++)pin('pump','brass',[x,.65+.096*Math.cos(i*Math.PI/3),-2.8+.096*Math.sin(i*Math.PI/3)],.012,.054,[0,0,Math.PI/2]);
  }
  pin('pump','brass',[9.65,.83,-2.8],.022,.28);
  // Bolted insulating jackets follow the actual upper warm-return main.
  for(let i=0;i<6;i++){
    const x=1.05+i*1.12;
    pin('manifold','graphite',[x,2.95,-2.7],.063,1.10,[0,0,Math.PI/2]);
    for(const dx of [-.47,.47])pin('manifold','steel',[x+dx,2.95,-2.7],.067,.022,[0,0,Math.PI/2]);
    pin('manifold','warm',[x,2.95,-2.7],.065,.11,[0,0,Math.PI/2]);
  }
  const rings=new T.TorusGeometry(1,.018,5,36);
  for(const z of [-1.72,-.56,.60,1.76])for(const x of [10.55,11.67]){
    for(const radius of [.17,.27,.37,.45])batch('rejection','steel',rings,[x,2.029,z],[radius,radius,radius],[-Math.PI/2,0,0]);
  }
  const wheel=new T.Mesh(new T.TorusGeometry(.12,.014,7,24),mats.warm);wheel.rotation.x=Math.PI/2;wheel.position.set(9.65,.99,-2.8);wheel.userData.id='pump';root.add(wheel);
  for(let i=0;i<3;i++)box('pump','warm',[9.65,.99,-2.8],[.22,.012,.015],[0,i*Math.PI/3,0]);
  for(const {id,type,geo,motion,parts} of batches.values()){
    const m=new T.InstancedMesh(geo,mats[type],parts.length);parts.forEach((v,i)=>m.setMatrixAt(i,v));
    m.userData.id=id;m.userData.fine=true;
    if(['sled','lid','plate'].includes(motion))m.userData.sled=true;
    if(motion==='lid')m.userData.lid=true;if(motion==='plate')m.userData.plate=true;
    (motion==='door'?door:root).add(m);
  }
}
