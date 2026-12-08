export const modelWalk=[
 {id:'server',title:'Power on an empty worker',text:'The fans are running and the network is up. Could this worker answer a prompt yet? Check how much model data is in its GPU memory.',meter:'Powered on · waiting for weights · 0 of 8 GiB resident'},
 {id:'storage',title:'Find the chosen checkpoint',text:'The checkpoint is the saved version of the weights chosen for serving. This example loads one 8 GiB checkpoint from shared storage. Its durable copy stays on these drives.',study:'ssd',focus:[2.16,1.14,1.83],dir:[-.4,.95,-1],distance:.84,notes:[['Flash packages',[2.145,1.13,1.79]],['Drive controller',[2.175,1.13,1.924]]],meter:'Checkpoint selected · 8 GiB on storage'},
 {id:'leaf',title:'Read the weights over the fabric',text:'The storage service sends the checkpoint to the worker through the facility network. These bytes are model parameters. User prompts will arrive later on a separate request.',track:['storage','leaf'],installed:true,meter:'Worker loading · storage read in progress'},
 {id:'dimm',title:'Stage a chunk in host memory',text:'The NIC delivers data into a host buffer. This loader streams chunks onward so it can reuse the same buffer for the next chunk.',meter:'Illustrative staging buffer · 1 GiB'},
 {id:'hbm',title:'Fill accelerator memory',text:'The loader copies each chunk into high-bandwidth memory beside the GPU. Copy a chunk and read the memory meter. The next stop shows the runtime after all eight chunks have arrived.',meter:'Checkpoint transfer · host memory to GPU memory',notes:[['Resident weights',[.075,1.30,.8]],['GPU die',[0,1.31,.8]]]},
 {id:'host-cpu',title:'Prepare the inference runtime',text:'The host binds the weights to the model’s operations, reserves working memory and runs a warm-up check. The serving gateway can route work here once the worker reports ready.',meter:'Readiness check passed · worker ready'},
 {id:'gpu',title:'Send a second request',text:'The first prompt has finished. Predict whether the next prompt needs another checkpoint read, then send it. This worker keeps the same model loaded between requests.',meter:'Warm worker · weights resident'}
];
export const peerWalk=[
 {id:'gpu',title:'Split one forward pass',text:'In this example GPU A holds the first group of transformer layers and GPU B holds the rest. GPU A processes a token and produces a list of numbers called an activation.'},
 {id:'fabric-link',title:'Send the intermediate result',text:'The dedicated link carries the activation to GPU B. Trace a four-value teaching example below. The model weights for each stage stay on its own GPU.',track:['gpu','fabric-link']},
 {id:'peer-gpu',title:'Finish on the second GPU',text:'GPU B consumes the activation and runs its layers to produce next-token scores. Serving software can now sample an output token. This is one way to divide a model across devices.',track:['fabric-link','peer-gpu'],distance:.55}
];
export const controlWalk=[
 {id:'return-probe',title:'Read the return sensor',text:'The temperature probe reports the rack’s returning coolant temperature. Predict what it will read a moment after compute load doubles.'},
 {id:'plant-control',title:'Compare the reading with the target',text:'This illustrative controller compares the reading with a 35 °C target and adjusts its fan command. Double the load and step the simulation to see which reading changes first.',track:['return-probe','plant-control']},
 {id:'rejection',title:'Observe the feedback',text:'A faster fan moves more air through the coils. Heat rejection increases, and the next sensor reading feeds back into the controller. Advance a few more samples and watch the temperature settle.',track:['plant-control','rejection']}
];
export function serve(resident){return {checkpointGiB:resident?0:8,residentGiB:8,forwardPass:true}}
export function pipeline(input){const activation=input.map((x,i)=>Math.max(0,x+[1,-1,2,0][i]));return {activation,score:activation.reduce((s,x,i)=>s+x*[1,2,-1,1][i],0)}}
export function initialPlant(){return {temp:35,fan:40,load:40,time:0,integral:0}}
export function samplePlant(s){
 // Lumped thermal mass of 50 kJ/K. At baseline 40% fan rejects 40 kW.
 const removed=s.fan*(s.temp-20)/15;
 const temp=s.temp+(s.load-removed)*5/50;
 const error=temp-35,integral=Math.max(-20,Math.min(55,s.integral+error*1.1));
 const fan=Math.max(15,Math.min(100,40+error*5+integral));
 return {load:s.load,time:s.time+5,temp,fan,integral};
}
