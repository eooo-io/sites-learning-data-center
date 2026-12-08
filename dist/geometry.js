import * as T from './three.module.js';
export const home={target:[0,.45,0],direction:[19,16,24],distance:39};
export function assemble(modules,{deferDetails=false}={}){
  const pending=[];
  const scene=new T.Scene(), model=new T.Group(), materials=new Map(), units=new Map();
  scene.add(model);
  const material=c=>{
    if(!materials.has(c))materials.set(c,new T.MeshStandardMaterial({color:c,roughness:.7,metalness:.19}));
    return materials.get(c);
  };
  function solid(id,geometry,p,scale,c){
    const mesh=new T.Mesh(geometry,material(c));
    mesh.position.fromArray(p);mesh.scale.fromArray(scale);mesh.userData.id=id;
    model.add(mesh);return mesh;
  }
  const boxGeo=new T.BoxGeometry(1,1,1);
  function cyl(id,p,r,h,c,n=12){
    if(!units.has(n))units.set(n,new T.CylinderGeometry(1,1,1,n));
    return solid(id,units.get(n),p,[r,h,r],c);
  }
  const api={detail(create){if(deferDetails)pending.push(create);else create()},box:(id,p,s,c)=>solid(id,boxGeo,p,s,c),cyl,pipe(id,points,r,c){
    const group=new T.Group();group.userData.id=id;model.add(group);
    for(let i=1;i<points.length;i++){
      const a=new T.Vector3(...points[i-1]),b=new T.Vector3(...points[i]),d=b.clone().sub(a);
      if(!d.lengthSq())continue;
      const m=cyl(id,a.lerp(b,.5).toArray(),r,d.length(),c,8);
      m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());group.add(m);
    }return group;
  }};
  for(const module of modules)module.build(T,model,api);
  model.traverse(o=>{if(o.userData.sled)o.userData.originalZ=o.position.z});
  return {scene,model,api,loadDetails(){for(const create of pending.splice(0))create();model.traverse(o=>{if(o.userData.sled && o.userData.originalZ===undefined)o.userData.originalZ=o.position.z})}};
}
export function cameraPose(camera,target,distance,dir=home.direction){
  camera.position.copy(new T.Vector3(...dir).normalize().multiplyScalar(distance).add(new T.Vector3(...target)));
  camera.lookAt(...target);camera.updateMatrixWorld();
}
export function cut(model,roof,wall,slide=0){
  model.traverse(o=>{
    if(o.userData.roof)o.visible=!roof;
    if(o.userData.wall)o.visible=!wall;
    if(o.userData.sled)o.position.z=o.userData.originalZ+slide;
  });
}
