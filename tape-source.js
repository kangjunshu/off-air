import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
window.mountTape=function(host,flip){
let r;try{r=new T.WebGLRenderer({alpha:true,antialias:true})}catch{return}
let s=new T.Scene,c=new T.PerspectiveCamera(32,2,.1,60),m=new T.Group,spins=[]
s.add(m);c.position.z=10
function add(parent,geo,color,x,y,z){
 let mesh=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.63,metalness:.13}))
 mesh.position.set(x,y,z);parent.add(mesh);return mesh
}
let box=(p,x,y,z,w,h,d,color)=>add(p,new RoundedBoxGeometry(w,h,d,2,.06),color,x,y,z)
let disc=(p,x,y,z,rad,color)=>add(p,new T.CylinderGeometry(rad,rad,.036,48).rotateX(Math.PI/2),color,x,y,z)
box(m,0,0,0,6.4,4,.65,0x282423)
for(let k=0;k<2;k++){
 let face=new T.Group;m.add(face);face.rotation.y=k*Math.PI
 let label=box(face,0,.3,.325,5.9,2.76,.025,0xffedcb)
 let tex=document.createElement('canvas');tex.width=1024;tex.height=480
 let a=tex.getContext('2d');a.fillStyle='#fef1da';a.fillRect(0,0,1024,480)
 a.fillStyle='#cc3023';a.fillRect(0,315,1024,165);a.fillRect(0,0,1024,14)
 a.fillStyle='#171719';a.font='900 83px monospace';a.fillText(k?'B   FM 103.1':'A   LAST TAKE',37,104)
 a.font='bold 36px monospace';a.fillText('C-60',884,95);a.fillStyle='#fff0dc';a.fillText('YUYE    //    STEREO                     01',52,449)
 let map=new T.CanvasTexture(tex);map.colorSpace=T.SRGBColorSpace;label.material.map=map;label.material.color.set(0xffffff)
 box(face,0,.2,.35,4.52,1.28,.062,0x1a1819)
 box(face,0,.2,.39,1.5,.68,.034,0x544a45)
 for(let j=-3;j<4;j++)box(face,j*.18,.19,.412,.023,j%2?.12:.3,.009,0xefdebd)
 for(let sign of [-1,1]){
 let wheel=new T.Group;face.add(wheel);wheel.position.set(1.48*sign,.2,.4);spins.push(wheel)
 disc(wheel,0,0,0,.49,0xffefd0);disc(wheel,0,0,.023,.345,0x181719)
 for(let j=0;j<6;j++){let angle=j*Math.PI/3;box(wheel,.33*Math.cos(angle),.33*Math.sin(angle),.05,.18,.09,.018,0xfff0d4).rotation.z=angle}
 for(let h of [-1,1]){disc(face,sign*2.98,1.77*h,.332,.09,0x908981);box(face,sign*2.98,1.77*h,.36,.14,.028,.01,0x111111).rotation.z=sign}
 }
 box(face,0,-1.57,.34,4.7,.8,.114,0x383433)
 for(let x of [-1.95,-1,1,1.95])disc(face,x,-1.67,.407,.13,0x090808)
}
s.add(new T.HemisphereLight(0xfff8eb,0xe4dace,2.3));let light=new T.DirectionalLight(0xfff8eb,2.1);light.position.set(4,6,6);s.add(light)
host.replaceChildren(r.domElement);r.setPixelRatio(Math.min(devicePixelRatio,1.8))
function resize(){let w=host.clientWidth,h=host.clientHeight;c.aspect=w/h;c.position.z=Math.max(9,12.7/c.aspect);c.updateProjectionMatrix();r.setSize(w,h)}
resize();let ob=new ResizeObserver(resize);ob.observe(host)
let start,base=0,target=0,back=false,tilt=0,frame
host.onpointerdown=e=>{start=e.clientX;host.setPointerCapture(e.pointerId)}
host.onpointermove=e=>{if(start!=null)target=base+(e.clientX-start)*Math.PI/(host.clientWidth*.49);tilt=(e.clientY-host.getBoundingClientRect().top)/host.clientHeight-.5}
host.onpointerup=host.onpointercancel=e=>{if(start==null)return;let dx=e.clientX-start;start=null;base+=Math.PI*(Math.abs(dx)<7?1:Math.abs(dx)>host.clientWidth*.13?Math.sign(dx):0);target=base;back=Math.abs(Math.round(base/Math.PI))%2===1;flip(back)}
function loop(t){
 if(!host.isConnected){ob.disconnect();s.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose()});r.dispose();return}
 m.rotation.y+=(target-m.rotation.y)*.13;m.rotation.x=.14*Math.cos(t/1100)+tilt*.35;m.rotation.z=-.07;m.position.y=.08*Math.sin(t/800)
 spins.forEach(w=>w.rotation.z=t*.00062);r.render(s,c);frame=requestAnimationFrame(loop)
}
loop(0);return ()=>{base+=Math.PI;target=base;back=!back;flip(back)}
}
