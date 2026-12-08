import * as T from './three.module.js';
import {OrbitControls} from './OrbitControls.js';
import {modules,byId,edges,point} from './catalog.js';
import {assemble,cameraPose,home,cut} from './geometry.js';
import {raster} from './project.js';
export function viewer(pick){
 const host=document.querySelector('#canvas'),markers=document.querySelector('#markers'),{scene,model,loadDetails}=assemble(modules,{deferDetails:true});
 let renderer,ctx;const surface=document.createElement('canvas');
 try{renderer=new T.WebGLRenderer({canvas:surface,antialias:true,alpha:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(1.7,devicePixelRatio));}
 catch{ctx=surface.getContext('2d');}
 host.append(surface);surface.tabIndex=0;surface.setAttribute('aria-label','Orbitable architectural cutaway. Select equipment with the component index or model labels.');
 const overlay=document.createElement('canvas');overlay.style='position:absolute;inset:0;pointer-events:none';host.append(overlay);const ink=overlay.getContext('2d');
 scene.add(new T.HemisphereLight(0xfff9ea,0x829eaa,2.4));
 const sun=new T.DirectionalLight(0xffedcd,2.3);sun.position.set(-14,24,16);scene.add(sun);
 const camera=new T.PerspectiveCamera(36,1,.006,220);
 const controls=new OrbitControls(camera,surface);controls.minDistance=.19;controls.maxDistance=83;controls.maxPolarAngle=Math.PI*.48;
 const ray=new T.Raycaster(),v=new T.Vector3(),mobile=()=>host.clientWidth<540;
 let dirty=true,active=true,selected='campus',slide=0,flow='',rev=false,w=0,h=0,last=0,target=null;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const moving=new Set(['server','gpu','psu','nic','plate','hbm','host-cpu','dimm','fabric-link']);
 function at(id,p){const a=[...p];if(moving.has(id))a[2]+=slide;return a}
 const tags=[['utility','Electrical yard'],['rack','Compute hall'],['rejection','Cooling plant']];
 for(const [id,title] of tags){const b=document.createElement('button');b.className='marker';b.textContent=title;b.onclick=()=>pick(id);markers.append(b)}
 function screen(p){v.fromArray(p).project(camera);return [(v.x+1)*w/2,(1-v.y)*h/2,v.z]}
 function paint(){
   const far=camera.position.distanceTo(controls.target)>6;
   if(!far)loadDetails();
   for(const obj of model.children)if(obj.userData.sled)obj.visible=!far;

   if(renderer)renderer.render(scene,camera);
   else {const a=surface.width,b=surface.height;ctx.putImageData(new ImageData(raster(model,camera,a,b),a,b),0,0)}
   tags.forEach(([id],i)=>{const a=[...byId.get(id).pos];a[1]=id==='rack'?3:2.9;const [x,y]=screen(a),b=markers.children[i];b.hidden=selected!=='campus'||x<20||x>w-20||y<28||y>h-20;b.style.left=x+'px';b.style.top=y+'px'});
 }
 function lines(t){
   ink.clearRect(0,0,w,h);if(!flow)return;
   const color={power:'#ffc261',data:'#56efdb',heat:'#ff9780'}[flow];ink.lineWidth=2;ink.strokeStyle=ink.fillStyle=color;
   for(const e of edges.filter(e=>e.flow===flow)){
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
 controls.addEventListener('change',()=>dirty=true);controls.addEventListener('start',()=>target=null);
 surface.addEventListener('keydown',e=>{
   const dx={ArrowLeft:-.15,ArrowRight:.15}[e.key],dy={ArrowUp:-.1,ArrowDown:.1}[e.key];
   if(dx===undefined&&dy===undefined)return;e.preventDefault();target=null;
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
 function aim(id,instant=false){selected=id;const n=byId.get(id),camp=id==='campus',p=camp?home.target:at(id,n.pos),d=camp?Math.max(home.distance,home.distance*1.65/camera.aspect):n.distance*(mobile()?1.25:1);
   const center=new T.Vector3(...p),pos=new T.Vector3(...home.direction).normalize().multiplyScalar(d).add(center);
   if(instant||reduced||!renderer){camera.position.copy(pos);controls.target.copy(center);controls.update();target=null}else target={center,pos};dirty=true;
 }
 function resize(){w=host.clientWidth;h=host.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.updateProjectionMatrix();if(renderer)renderer.setSize(w,h,false);else{const scale=Math.min(1,850/w);surface.width=Math.round(w*scale);surface.height=Math.round(h*scale)}overlay.width=w;overlay.height=h;aim(selected,true)}
 new ResizeObserver(resize).observe(host);resize();
 let frames=0,ms=0;
 function draw(t){requestAnimationFrame(draw);if(!active||document.hidden||!w)return;
   if(target){controls.target.lerp(target.center,.18);camera.position.lerp(target.pos,.18);if(camera.position.distanceTo(target.pos)<.002){controls.target.copy(target.center);camera.position.copy(target.pos);target=null}controls.update();dirty=true}
   if(dirty){const start=performance.now();paint();ms+=performance.now()-start;frames++;surface.dataset.meanRenderMs=(ms/frames).toFixed(2);surface.dataset.renderer=renderer?'WebGL':'Canvas projection';dirty=false;lines(t)}
   else if(flow&&!reduced&&t-last>33){lines(t);last=t}
 }
 requestAnimationFrame(draw);
 return {aim,flow(f,r=false){flow=f;rev=r;dirty=true},cut(roof,wall,s){if(s)loadDetails();slide=s?.8:0;cut(model,roof,wall,slide);dirty=true},active(on){active=on;dirty=true;if(on)resize()},zoom(f){target=null;camera.position.sub(controls.target).multiplyScalar(f).add(controls.target);controls.update();dirty=true}};
}
