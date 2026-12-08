import * as campus from './systems/campus.js';
import * as compute from './systems/compute.js';
import * as power from './systems/electrical.js';
import * as cooling from './systems/cooling.js';
import * as network from './systems/network.js';
import * as worker from './systems/worker.js';
export const modules=[campus,compute,power,cooling,network,worker], nodes=modules.flatMap(m=>m.nodes),edges=modules.flatMap(m=>m.edges),byId=new Map(nodes.map(n=>[n.id,n]));
export {power,cooling,network};
export function point(id,port){const n=byId.get(id);return n.pos.map((v,i)=>v+(n.ports?.[port]?.offset[i]??0))}
