import * as T from './three.module.js';
import {OrbitControls} from './OrbitControls.js';
import {energized} from './flow-walks.js';
import {modules,byId,edges,point} from './catalog.js';
import {assemble,cameraPose,home,cut} from './geometry.js';
import {drawOutage} from './outage-overlay.js';
import {raster} from './project.js';
export function viewer(pick){
 const host=document.querySelector('#canvas'),markers=document.querySelector('#markers'),{scene,model,loadDetails}=assemble(modules,{deferDetails:true});
 let renderer,ctx;const surface=document.createElement('canvas');
 try{renderer=new T.WebGLRenderer({canvas:surface,antialias:true,alpha:true,powerPreference:'low-power'});renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.setPixelRatio(Math.min(1.7,devicePixelRatio));}
 catch{ctx=surface.getContext('2d');}
 host.append(surface);surface.tabIndex=0;surface.setAttribute('aria-label','Orbitable architectural cutaway. Select equipment with the component index or model labels.');
 const overlay=document.createElement('canvas');overlay.style='position:absolute;inset:0;pointer-events:none';host.append(overlay);const ink=overlay.getContext('2d');
 scene.add(new T.HemisphereLight(0xfff9ea,0x829eaa,2.4));
 const sun=new T.DirectionalLight(0xffedcd,2.3);sun.position.set(-14,24,16);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-20,right:20,top:15,bottom:-15,near:1,far:65});sun.shadow.normalBias=.009;scene.add(sun);
 const taskLight=new T.PointLight(0xffdfb8,2.4,6);taskLight.position.set(-.6,2.6,.6);scene.add(taskLight);
 model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});

 const camera=new T.PerspectiveCamera(36,1,.006,220);
 const controls=new OrbitControls(camera,surface);controls.minDistance=.19;controls.maxDistance=83;controls.maxPolarAngle=Math.PI*.48;
 const ray=new T.Raycaster(),v=new T.Vector3(),mobile=()=>host.clientWidth<540;
 let incident=null,shot={},pose={},travel=null,mechanism=null,lastCut=null;
 let currentCut={slide:0,door:0,lid:0,plate:0};
 let dirty=true,active=true,selected='campus',slide=0,flow='',rev=false,w=0,h=0,last=0,target=null;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const moving=new Set(['server','gpu','psu','nic','plate','hbm','host-cpu','dimm','fabric-link','peer-gpu']);
 function at(id,p){const a=[...p];if(moving.has(id))a[2]+=slide;if(id==='plate'&&pose.plate){a[0]-=.13;a[1]+=.053}return a}
 const tags=[['utility','Electrical yard'],['rack','Compute hall'],['rejection','Cooling plant']];
 for(const [id,title] of tags){const b=document.createElement('button');b.className='marker';b.textContent=title;b.onclick=()=>pick(id);markers.append(b)}
 function screen(p){v.fromArray(p).project(camera);return [(v.x+1)*w/2,(1-v.y)*h/2,v.z]}
 function paint(){
   const far=camera.position.distanceTo(controls.target)>10;
   if(!far)loadDetails();
   for(const obj of model.children){
     if(obj.userData.sled||obj.userData.fine||obj.userData.door)obj.visible=!far;
     if(obj.userData.study)obj.visible=!far&&shot.study===obj.userData.study;
     if(obj.userData.cover)obj.visible=shot.study!==obj.userData.cover&&(!obj.userData.sled||!far);
     if(['cluster','cpu-rack','storage'].includes(obj.userData.id)&&!obj.userData.study&&!obj.userData.cover){
       const foreground=obj.userData.id!=='cluster'&&incident&&!incident.split;
       obj.visible=!shot.rear&&!foreground;
     }
   }

   if(renderer)renderer.render(scene,camera);
   else {const a=surface.width,b=surface.height;ctx.putImageData(new ImageData(raster(model,camera,a,b),a,b),0,0)}
   tags.forEach(([id],i)=>{const a=[...byId.get(id).pos];a[1]=id==='rack'?3:2.9;const [x,y]=screen(a),b=markers.children[i];b.hidden=selected!=='campus'||x<20||x>w-20||y<28||y>h-20;b.style.left=x+'px';b.style.top=y+'px'});
 }
 function lines(t){
   ink.clearRect(0,0,w,h);
   const notes=shot.notes??(shot.rear?[['Optical fiber',[.17,1.81,-.77]],['Power cord',[-.20,.69,-.70]],['Coolant return',[.28,1.34,-.69]]]:
     pose.plate?[['Interface pad',[0,1.311,.8]],['Coolant channels',[-.13,1.373,.8]]]:[]);
   const font=mobile()?10:12;
   ink.save();ink.font=font+'px ui-monospace, monospace';ink.lineWidth=1;
   notes.forEach(([label,p],i)=>{
     const [x,y,z]=screen(p);if(Math.abs(z)>1||x<0||x>w||y<0||y>h)return;
     const len=ink.measureText(label).width+14,left=i%2===0;
     const tx=left?12:w-len-12,ty=Math.min(h-44,Math.max(70,h*(.30+i*.16)));
     ink.strokeStyle='#c2d6c9';ink.beginPath();ink.moveTo(x,y);ink.lineTo(left?tx+len:tx,ty);ink.stroke();
     ink.fillStyle='#ddf2d5';ink.beginPath();ink.arc(x,y,2,0,Math.PI*2);ink.fill();
     ink.fillStyle='#183036';ink.fillRect(tx,ty-10,len,20);ink.fillStyle='#e7eee6';ink.fillText(label,tx+7,ty+4);
   });ink.restore();
   if(incident){drawOutage(ink,screen,incident,w,h,slide);return}
   if(!flow)return;
   const color={model:'#d6b2ff',peer:'#f4b4d7',control:'#aadc87',power:'#ffc261',data:'#56efdb',heat:'#ff9780'}[flow];ink.lineWidth=2;ink.strokeStyle=ink.fillStyle=color;
   for(const e of edges.filter(e=>e.flow===flow&&energized(e,shot.source))){
    const route=[at(e.from,point(e.from,e.fromPort)),...(e.via||[]),at(e.to,point(e.to,e.toPort))].map(screen);if(rev&&flow==='data')route.reverse();
    ink.setLineDash(flow==='heat'?[5,4]:flow==='power'?[10,3]:[]);
    for(let i=1;i<route.length;i++){const [x,y,z]=route[i-1],[a,b,c]=route[i];
      if(Math.abs(z)>1||Math.abs(c)>1)continue;
      ink.beginPath();ink.moveTo(x,y);ink.lineTo(a,b);ink.stroke();
      const dx=a-x,dy=b-y,len=Math.hypot(dx,dy);if(len<14)continue;
      const f=reduced?.56:.2+.6*((t/2400)%1),px=x+dx*f,py=y+dy*f,ang=Math.atan2(dy,dx);
      ink.save();ink.translate(px,py);ink.rotate(ang);ink.beginPath();ink.moveTo(5,0);ink.lineTo(-4,-3);ink.lineTo(-4,3);ink.fill();ink.restore();
    }}
 }
 controls.addEventListener('change',()=>dirty=true);controls.addEventListener('start',()=>{target=null;travel=null;host.dispatchEvent(new Event('manualorbit'))});
 surface.addEventListener('keydown',e=>{
   const dx={ArrowLeft:-.15,ArrowRight:.15}[e.key],dy={ArrowUp:-.1,ArrowDown:.1}[e.key];
   if(dx===undefined&&dy===undefined)return;e.preventDefault();target=null;travel=null;
   const sphere=new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
   sphere.theta+=dx||0;sphere.phi=T.MathUtils.clamp(sphere.phi+(dy||0),.1,1.48);
   camera.position.setFromSpherical(sphere).add(controls.target);controls.update();dirty=true
 });
 const pointers=new Set();let tap=null;
 surface.addEventListener('pointerdown',e=>{pointers.add(e.pointerId);tap=pointers.size===1?[e.clientX,e.clientY]:null});
 surface.addEventListener('pointercancel',e=>{pointers.delete(e.pointerId);tap=null});
 surface.addEventListener('pointermove',e=>{if(tap&&Math.hypot(e.clientX-tap[0],e.clientY-tap[1])>5)tap=null});
 surface.addEventListener('pointerup',e=>{
   pointers.delete(e.pointerId);const origin=tap;tap=null;
   if(!origin||pointers.size||Math.hypot(e.clientX-origin[0],e.clientY-origin[1])>5)return;const r=surface.getBoundingClientRect();
   ray.setFromCamera(new T.Vector2((e.clientX-r.left)/w*2-1,-(e.clientY-r.top)/h*2+1),camera);
   const hit=ray.intersectObjects(model.children,true).find(hit=>{for(let o=hit.object;o;o=o.parent)if(!o.visible)return false;return byId.has(hit.object.userData.id)});
   if(hit)pick(hit.object.userData.id);
 });
 function aim(id,instant=false){
   selected=id;travel=null;const n=byId.get(id),camp=id==='campus',p=shot.focus||(camp?home.target:at(id,n.pos));
   const d=camp?Math.max(home.distance,home.distance*1.65/camera.aspect):(shot.distance||n.distance)*(mobile()?1.25:1);
   const dir=shot.dir||(shot.rear?[1,.5,-2.35]:pose.plate?[.38,1.3,1.2]:home.direction);
   const center=new T.Vector3(...p),offset=new T.Vector3(...dir).normalize().multiplyScalar(d),pos=center.clone().add(offset);
   if((shot.track||shot.direction==='return'&&shot.dir)&&!instant&&!reduced){
     const returning=shot.direction==='return';
     let route=[];
     if(returning){
       let id='gpu',edge;
       while((edge=edges.find(e=>e.flow==='data'&&e.to===id))){route.push(point(edge.to,edge.toPort),...[...(edge.via||[])].reverse(),point(edge.from,edge.fromPort));id=edge.from}
     }else{
       const edge=edges.find(e=>e.flow===flow&&e.from===shot.track[0]&&e.to===shot.track[1])||edges.find(e=>e.from===shot.track[0]&&e.to===shot.track[1]);
       route=[at(edge.from,point(edge.from,edge.fromPort)),...(edge.via||[]),at(edge.to,point(edge.to,edge.toPort))];
     }
     const points=[...route,p].map(a=>new T.Vector3(...a));
     const path=new T.CurvePath();let last=controls.target.clone();
     for(const pt of points){if(pt.distanceTo(last)>.001){path.add(new T.LineCurve3(last,pt));last=pt}}
     if(path.curves.length){travel={path,offset,duration:returning?3000:1850,startOffset:camera.position.clone().sub(controls.target),start:performance.now()};target=null;dirty=true;return}
   }
   if(instant||reduced||!renderer){camera.position.copy(pos);controls.target.copy(center);controls.update();target=null}else target={center,pos};dirty=true;
 }
 function resize(){w=host.clientWidth;h=host.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.updateProjectionMatrix();if(renderer)renderer.setSize(w,h,false);else{const scale=Math.min(1,850/w);surface.width=Math.round(w*scale);surface.height=Math.round(h*scale)}overlay.width=w;overlay.height=h;aim(selected,true)}
 new ResizeObserver(resize).observe(host);resize();
 let frames=0,ms=0;
 function draw(t){requestAnimationFrame(draw);if(!active||document.hidden||!w)return;
   if(mechanism){
     const u=Math.min(1,(t-mechanism.start)/650),f=u*u*(3-2*u);
     for(const k of Object.keys(currentCut))currentCut[k]=mechanism.from[k]+(mechanism.to[k]-mechanism.from[k])*f;
     cut(model,mechanism.roof,mechanism.wall,currentCut.slide,currentCut);dirty=true;
     if(u===1)mechanism=null;
   }
   if(travel){
     const u=Math.min(1,(t-travel.start)/travel.duration),f=u*u*(3-2*u);
     controls.target.copy(travel.path.getPoint(f));
     camera.position.copy(travel.startOffset).lerp(travel.offset,f).add(controls.target);controls.update();dirty=true;
     if(u===1)travel=null;
   }
   if(target){controls.target.lerp(target.center,.18);camera.position.lerp(target.pos,.18);if(camera.position.distanceTo(target.pos)<.002){controls.target.copy(target.center);camera.position.copy(target.pos);target=null}controls.update();dirty=true}
   if(dirty){const start=performance.now();paint();ms+=performance.now()-start;frames++;surface.dataset.meanRenderMs=(ms/frames).toFixed(2);surface.dataset.renderer=renderer?'WebGL':'Canvas projection';dirty=false;lines(t)}
   else if(flow&&!reduced&&t-last>33){lines(t);last=t}
 }
 requestAnimationFrame(draw);
 return {aim,incident(value){incident=value;dirty=true},flow(f,r=false){flow=f;rev=r;dirty=true},cut(roof,wall,s,action,frame){pose=action;shot=frame;if(s||frame.rear||action.door)loadDetails();slide=s?.8:0;
 const to={slide,door:+action.door,lid:+action.lid,plate:+action.plate};
 const key=JSON.stringify([roof,wall,to]);if(key!==lastCut){
   if(lastCut===null||reduced){currentCut=to;cut(model,roof,wall,slide,to);mechanism=null}
   else mechanism={from:{...currentCut},to,start:performance.now(),roof,wall};
   lastCut=key;
 }dirty=true},active(on){active=on;dirty=true;if(on)resize()},zoom(f){target=null;travel=null;camera.position.sub(controls.target).multiplyScalar(f).add(controls.target);controls.update();dirty=true}};
}
