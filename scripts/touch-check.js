import assert from 'node:assert/strict';
import {PerspectiveCamera} from '../dist/three.module.js';
import {OrbitControls} from '../dist/OrbitControls.js';
class TouchSurface extends EventTarget{
  style={};clientWidth=390;clientHeight=360;
  setPointerCapture(){} releasePointerCapture(){}
  getBoundingClientRect(){return {left:0,top:0,width:390,height:360}}
}
const el=new TouchSurface(),camera=new PerspectiveCamera(36,390/360,.006,220);
camera.position.set(12,9,13);
const orbit=new OrbitControls(camera,el);
function pointer(type,id,x,y){const e=new Event('pointer'+type);Object.assign(e,{pointerId:id,pointerType:'touch',pageX:x,pageY:y,clientX:x,clientY:y});el.dispatchEvent(e)}
const before=camera.position.clone();
pointer('down',1,100,150);pointer('move',1,150,155);pointer('up',1,150,155);
assert.ok(camera.position.distanceTo(before)>1,'Single finger orbits the scene');
const start=camera.position.distanceTo(orbit.target);
pointer('down',1,100,150);pointer('down',2,200,150);pointer('move',2,250,150);
assert.ok(camera.position.distanceTo(orbit.target)<start,'Spreading fingers zooms toward selection');
pointer('up',2,250,150);pointer('up',1,100,150);
console.log('Portrait synthetic touch orbit and pinch checks passed.');
