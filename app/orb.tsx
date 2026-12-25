'use client'
import {useEffect,useRef} from 'react'
export default function Orb(){
 const el=useRef<HTMLCanvasElement>(null)
 useEffect(()=>{
 const c=el.current!,g=c.getContext('2d')!
 let id=0,last=-50,x=0,y=0
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
 c.onpointermove=e=>{x=e.offsetX/c.clientWidth-.5;y=e.offsetY/c.clientHeight-.5}
 function frame(t:number){
 if(!reduce)id=requestAnimationFrame(frame)
 if(t-last<39)return
 last=t
 const a=t*.00021+x*.45,b=.53+Math.sin(t*.00036)*.24+y*.48,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b)
 g.clearRect(0,0,1000,1000)
 const lines=[]
 for(let j=0;j<185;j++){
 const u=j*Math.PI*2/185
 let line=new Path2D(),z=0
 for(let k=0;k<=72;k++){
 const v=k*Math.PI*2/72,twist=1.5*u+t*.00031
 const r=.94+.36*Math.cos(v)*Math.cos(twist)-.18*Math.sin(v)*Math.sin(twist)+.15*Math.sin(3*u)
 const X=r*Math.cos(u),Y=r*Math.sin(u),Z=.35*Math.sin(3*u+t*.0003)+.36*Math.cos(v)*Math.sin(twist)+.18*Math.sin(v)*Math.cos(twist)
 const h=Y*cb+Z*sb,d=Z*cb-Y*sb,s=322/(1-d*.19)
 z+=d/73
 line.lineTo(500+s*(X*ca-h*sa),500+s*(X*sa+h*ca))
 }
 lines.push({line,z,j})
 }
 for(const {line,z,j} of lines.sort((a,b)=>a.z-b.z)){
 let light=58+z*30+12*Math.cos(j*.135+t*.0007)
 g.fillStyle='rgba(97,26,66,.26)';g.fill(line);g.lineWidth=2.6
 g.strokeStyle='hsl('+(346+z*38+14*Math.sin(j*.041))+' 83% '+light+'%)';g.stroke(line)
 }
 }
 frame(0);return()=>cancelAnimationFrame(id)
 },[])
 return <canvas className="orb" width="1000" height="1000" aria-hidden ref={el}/>
}
