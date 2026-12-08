import fs from 'node:fs';
import * as T from '../dist/three.module.js';
import {assemble,cameraPose,cut} from '../dist/geometry.js';
import {modules,byId} from '../dist/catalog.js';
import {raster} from '../dist/project.js';
import {powerWalk,dataWalk} from '../dist/flow-walks.js';
const shot=[...powerWalk,...dataWalk].find(s=>s.study===process.argv[2]);
const cam=new T.PerspectiveCamera(36,1040/590,.006,220);
const {model}=assemble(modules),slide=shot.id==='psu'?.8:0;
cut(model,true,true,slide);
for(const o of model.children){if(o.userData.cover)o.visible=o.userData.cover!==shot.study;if(o.userData.study)o.visible=o.userData.study===shot.study}
const focus=shot.focus||byId.get(shot.id).pos.map((v,i)=>v+(i===2?slide:0));
cameraPose(cam,focus,shot.distance,shot.dir);
fs.writeFileSync(process.argv[3],raster(model,cam,1040,590));
