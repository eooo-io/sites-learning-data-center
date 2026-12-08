// These in-place cutaways share the pick IDs of their installed hardware.
export function buildFlowDetails(T,root,api){
 const groups=new Map();
 function part(id,study,form,p,s,color,rot=[0,0,0]){
   const key=[id,study,form,color].join('|');
   if(!groups.has(key))groups.set(key,{id,study,form,color,mats:[]});
   const o=new T.Object3D();o.position.fromArray(p);o.scale.fromArray(s);o.rotation.set(...rot);o.updateMatrix();groups.get(key).mats.push(o.matrix);
 }
 const box=(...a)=>part(a[0],a[1],'box',...a.slice(2)),pin=(...a)=>part(a[0],a[1],'pin',...a.slice(2)),ring=(...a)=>part(a[0],a[1],'ring',...a.slice(2));
 const steel=0x9caeb1,ink=0x233339,copper=0xc4814f,ivory=0xdedbc3,pcb=0x327765,brass=0xc9a65a,blue=0x41879c;
 const x=-2.94,y=1.59;
 for(const side of [-1,1]){
   const xx=x+side*.014;
   box('spine','optic',[xx,y,-2.763],[.021,.02,.042],blue);
   pin('spine','optic',[xx,y,-2.789],[.006,.023,.006],ivory,[Math.PI/2,0,0]);
   box('spine','optic',[xx,y,-2.727],[.014,.016,.034],ink);
   box('spine','optic',[xx,1.603,-2.905],[.018,.012,.026],side>0?copper:steel);
   box('spine','optic',[xx,1.592,-2.857],[.022,.03,.025],ink);
   for(let j=0;j<5;j++)box('spine','optic',[xx-.012+j*.005,1.596,-2.983],[.003,.002,.024],brass);
   box('spine','', [xx,y,-2.99],[.021,.018,.062],blue);
 }
 box('spine','optic',[x,1.591,-2.925],[.068,.006,.136],pcb);
 box('spine','optic',[x,1.605,-2.945],[.028,.01,.022],ink);
 box('spine','optic',[x-.071,1.64,-2.928],[.07,.004,.137],steel);
 for(const side of [-1,1])box('spine','optic',[x-.071+side*.034,1.635,-2.928],[.004,.014,.137],steel);
 for(let i=0;i<5;i++)box('spine','optic',[x+.024,1.596,-2.93+i*.008],[.009,.003,.004],ivory);
 for(const x of [-3.155,-3.125]){
   box('fiber','',[x,.86,-4.71],[.024,.033,.066],blue);
   const p=[[x,.86,-4.69],[x,.84,-4.62],[x+.09,.66,-4.61],[x+.22,.54,-4.64],[x+.28,.62,-4.66],[x+.26,.74,-4.73]];
   api.pipe('fiber',p,.006,0x63bba6).userData.fine=true;
 }
 for(let i=-1;i<=1;i++){
   const x=-11.9+i*.30;
   box('xfmr','windings',[x,.91,1.1],[.12,.98,.17],ink);
   for(let j=0;j<16;j++)ring('xfmr','windings',[x,.57+j*.042,1.1],[.117,.117,.13],j%4?copper:ivory,[Math.PI/2,0,0]);
 }
 for(const yy of [.40,1.43])for(let n=0;n<5;n++)box('xfmr','windings',[-11.9,yy+n*.012,1.1],[.86,.009,.21],n%2?steel:ink);
 // Cab chassis and slide rails remain behind the withdrawn battery drawer.
 for(const x of [-9.18,-8.25])for(const z of [-.97,-.19])
   box('ups','battery',[x,.99,z],[.034,1.58,.036],steel);
 for(const yy of [.22,1.76])box('ups','battery',[-8.72,yy,-.59],[.98,.036,.84],steel);
 box('ups','battery',[-8.72,.99,-.975],[.96,1.53,.022],ink);
 for(let j=0;j<4;j++)for(const x of [-9.15,-8.74])box('ups','battery',[x,.32+j*.30,-.46],[.025,.036,.68],steel);
 // Engine cross-section: crankcase, opposing cylinder banks, coupling and alternator.
 box('generator','engine',[-10.42,.60,-2.36],[1.13,.37,.60],ink);
 for(let i=0;i<4;i++)for(const side of [-1,1]){
   const x=-10.83+i*.26;
   pin('generator','engine',[x,.88,-2.36+side*.17],[.108,.43,.108],steel,[side*.40,0,0]);
   box('generator','engine',[x,1.10,-2.36+side*.27],[.20,.12,.19],blue,[side*.40,0,0]);
 }
 pin('generator','engine',[-9.87,.69,-2.36],[.14,.20,.14],brass,[0,0,Math.PI/2]);
 pin('generator','engine',[-9.57,.69,-2.36],[.30,.43,.30],steel,[0,0,Math.PI/2]);
 for(let j=0;j<7;j++)ring('generator','engine',[-9.75+.057*j,.69,-2.36],[.30,.30,.30],ink,[0,Math.PI/2,0]);
 for(const x of [-11.23,-9.17])for(const z of [-2.88,-1.84])box('generator','engine',[x,.94,z],[.045,1.12,.045],steel);
 box('generator','engine',[-10.2,1.53,-2.36],[2.30,.05,1.12],brass);
 // Two feeder breakers and a common load bus form the illustrative transfer section.
 for(const x of [-9.90,-9.40]){
   box('switchgear','transfer',[x,.97,1.32],[.34,1.24,.15],ink);
   box('switchgear','transfer',[x,1.24,1.43],[.19,.25,.08],steel);
   box('switchgear','transfer',[x,1.26,1.49],[.09,.075,.09],brass);
   for(let j=-1;j<=1;j++){
     box('switchgear','transfer',[x+j*.075,.76,1.46],[.034,.39,.032],copper);
     pin('switchgear','transfer',[x+j*.075,.59,1.48],[.021,.02,.021],steel,[Math.PI/2,0,0]);
   }
 }
 box('switchgear','transfer',[-9.65,.55,1.46],[.74,.06,.035],copper);
 for(let j=0;j<4;j++){
   const yy=.42+j*.30,z=j===1?-.10:-.35;
   box('ups','battery',[-8.94,yy,z],[.40,.17,.43],ink);
   box('ups','battery',[-8.94,yy-.08,z+.018],[.44,.025,.48],steel);
   for(let c=0;c<3;c++){
     const x=-9.074+c*.131;box('ups','battery',[x,yy+.075,z],[.123,.042,.38],blue);
     for(const side of [-1,1])pin('ups','battery',[x+side*.04,yy+.11,z+.11],[.014,.024,.014],side<0?copper:steel);
     if(c<2)box('ups','battery',[x+.067,yy+.122,z+.11],[.059,.012,.023],copper);
   }
 }
 box('ups','battery',[-8.48,1.16,-.45],[.36,.60,.28],pcb);
 for(let i=0;i<9;i++)box('ups','battery',[-8.62+i*.033,1.31,-.27],[.014,.24,.14],steel);
 for(const x of [-8.57,-8.44])pin('ups','battery',[x,.99,-.27],[.049,.14,.049],ink);
 for(const x of [-8.72,-8.68])box('ups','battery',[x,.92,-.27],[.016,1.15,.027],copper);
 box('psu','supply',[-.22,1.291,-.406],[.13,.008,.18],pcb);
 pin('psu','supply',[-.237,1.319,-.42],[.019,.05,.019],ink);
 box('psu','supply',[-.19,1.311,-.38],[.034,.033,.046],brass);
 for(let i=0;i<5;i++)box('psu','supply',[-.255+i*.009,1.314,-.35],[.004,.044,.032],steel);
 box('psu','supply',[-.36,1.38,-.405],[.14,.005,.21],steel);
 const geos={box:new T.BoxGeometry(),pin:new T.CylinderGeometry(1,1,1,14),ring:new T.TorusGeometry(1,.12,7,26)};
 for(const {id,study,form,color,mats} of groups.values()){
   const mesh=new T.InstancedMesh(geos[form],new T.MeshStandardMaterial({color,metalness:color===steel||color===copper?.58:.15,roughness:.48}),mats.length);
   mats.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.userData.id=id;mesh.userData.study=study;mesh.userData.fine=true;
   if(id==='psu')mesh.userData.sled=true;
   mesh.visible=!study;root.add(mesh);
 }
}
