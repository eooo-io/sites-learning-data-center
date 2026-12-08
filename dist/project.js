// Orthographic-looking perspective fallback and reproducible inspection plates.
import * as T from './three.module.js';
export function triangles(root,camera,width,height){
  root.updateMatrixWorld(true);camera.updateMatrixWorld(true);
  const vp=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  const mat=new T.Matrix4(),instance=new T.Matrix4(),world=new T.Matrix4(),light=new T.Vector3(-.45,1,.6).normalize();
  const ab=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),normal=new T.Vector3(),m3=new T.Matrix3(),rows=[];
  root.traverseVisible(mesh=>{
    if(!mesh.isMesh||!mesh.geometry.attributes.position)return;
    const g=mesh.geometry,p=g.attributes.position,idx=g.index, count=idx?idx.count:p.count;
    const material=Array.isArray(mesh.material)?mesh.material[0]:mesh.material;
    const rgb=material.color??new T.Color(0x99aabb);
    const color=rgb.getHex(),R=color>>16,G=color>>8&255,B=color&255;
    for(let k=0;k<(mesh.isInstancedMesh?mesh.count:1);k++){
      world.copy(mesh.matrixWorld);if(mesh.isInstancedMesh){mesh.getMatrixAt(k,instance);world.multiply(instance)}
      mat.multiplyMatrices(vp,world);m3.getNormalMatrix(world);
      for(let i=0;i<count;i+=3){
        a.fromBufferAttribute(p,idx?idx.getX(i):i);b.fromBufferAttribute(p,idx?idx.getX(i+1):i+1);c.fromBufferAttribute(p,idx?idx.getX(i+2):i+2);
        normal.subVectors(b,a).cross(ab.subVectors(c,a)).applyMatrix3(m3).normalize();
        a.applyMatrix4(mat);b.applyMatrix4(mat);c.applyMatrix4(mat);
        if((b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x)<=0||Math.min(a.z,b.z,c.z)<-1||Math.max(a.z,b.z,c.z)>1)continue;
        if(Math.min(a.x,b.x,c.x)>1||Math.max(a.x,b.x,c.x)<-1||Math.min(a.y,b.y,c.y)>1||Math.max(a.y,b.y,c.y)<-1)continue;
        const lambert=Math.max(0,normal.dot(light));
        const sheen=(material.metalness??0)*Math.pow(lambert,3+6*(1-(material.roughness??1)));
        const shade=.64+.49*lambert+.23*sheen;
        const col=(Math.min(255,R*shade)<<16)|(Math.min(255,G*shade)<<8)|Math.min(255,B*shade);
        rows.push([(a.z+b.z+c.z)/3,'#'+col.toString(16).padStart(6,'0'),(1+a.x)*width/2,(1-a.y)*height/2,(1+b.x)*width/2,(1-b.y)*height/2,(1+c.x)*width/2,(1-c.y)*height/2,a.z,b.z,c.z]);
      }
    }
  });
  return rows;
}
export function raster(root,camera,w,h){
 const rgba=new Uint8ClampedArray(w*h*4),packed=new Uint32Array(rgba.buffer),depth=new Float64Array(w*h).fill(Infinity);
 for(const [,hex,x0,y0,x1,y1,x2,y2,z0,z1,z2] of triangles(root,camera,w,h)){
  const area=(x1-x0)*(y2-y0)-(y1-y0)*(x2-x0);if(!area)continue;
  const minX=Math.max(0,Math.floor(Math.min(x0,x1,x2))),maxX=Math.min(w-1,Math.ceil(Math.max(x0,x1,x2)));
  const minY=Math.max(0,Math.floor(Math.min(y0,y1,y2))),maxY=Math.min(h-1,Math.ceil(Math.max(y0,y1,y2)));
  const rgb=parseInt(hex.slice(1),16),pixel=(255<<24)|((rgb&255)<<16)|(rgb&65280)|(rgb>>16);
  for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){
    const dx=x+.5-x0,dy=y+.5-y0,u=(dx*(y2-y0)-dy*(x2-x0))/area,v=((x1-x0)*dy-(y1-y0)*dx)/area;
    if(u<0||v<0||u+v>1)continue;
    const i=y*w+x,z=z0+u*(z1-z0)+v*(z2-z0);if(z>=depth[i])continue;
    depth[i]=z;packed[i]=pixel;
  }
 }
 return rgba;
}
