// Project the incident onto the same cabinet bays and GPU packages as the cutaway.
export function drawOutage(ctx, project, frame, width, height, slide){
  const mint='#87edd1',amber='#ffce79',red='#ff8d8c';
  function face(points,down){
    ctx.beginPath();
    points.map(project).forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
    ctx.closePath();ctx.fillStyle=down?'rgba(15,9,16,.85)':'rgba(55,207,166,.14)';
    ctx.fill();ctx.strokeStyle=down?red:mint;ctx.stroke();
  }
  function tag(point,text,color,align,row){
    const [x,y,z]=project(point);if(Math.abs(z)>1)return;
    const length=ctx.measureText(text).width+14;
    const tx=align==='left'?10:width-length-10,ty=height*row;
    const edge=align==='left'?tx+length:tx;
    ctx.strokeStyle=color;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(edge,ty);ctx.stroke();
    ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,3,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#182a30';ctx.fillRect(tx,ty-12,length,24);ctx.fillStyle=color;ctx.fillText(text,tx+7,ty+4);
  }
  ctx.save();ctx.font=(width<480?'11':'13')+'px ui-monospace, monospace';ctx.lineWidth=1.6;
  if(frame.split){
    const z=slide-.30;
    face([[-.03,1.306,z-.06],[.11,1.306,z-.06],[.11,1.306,z+.06],[-.03,1.306,z+.06]],!frame.online);
    tag([0,1.31,slide],'GPU A · online',mint,'left',.40);
    tag([.04,1.30,z],'GPU B · '+(frame.online?'online':'offline'),frame.online?mint:red,'right',.62);
  }else{
    for(const [x,low,high,down] of [[0,frame.run===0?1.19:.09,frame.run===0?1.33:2.06,frame.down],[-2.2,.09,2.06,false]]){
      const a=x-.31,b=x+.31,z=.575;
      face([[a,low,z],[b,low,z],[b,high,z],[a,high,z]],down);
    }
    const bReady=frame.worker==='B1'||frame.run===2;
    tag([0,1.26,.575],'A · '+frame.a,frame.down?red:mint,'right',.40);
    tag([-2.2,1.4,.575],'B · '+frame.b,bReady?mint:amber,'left',.60);
    if(frame.worker){
      const x=frame.worker==='A2'?0:-2.2;
      const path=[[0,2.4,-.48],[x,2.4,-.48],[x,1.65,.58]].map(project);
      ctx.strokeStyle=mint;ctx.setLineDash([6,3]);ctx.beginPath();path.forEach(([px,py],i)=>i?ctx.lineTo(px,py):ctx.moveTo(px,py));ctx.stroke();
    }
  }
  ctx.restore();
}
