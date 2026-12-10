// Bus stops: small shelters at the main corners of the island. Stand at one and press Take the bus to pick any other stop.
import {seabedFrame} from './reef-seabed-layout.js';

export const BUS_STOPS=[
  {id:'hub',name:'Town Center',x:5,z:9,yaw:Math.PI},
  {id:'north',name:'North Road',x:5,z:-72,yaw:-Math.PI/2},
  {id:'west',name:'West Bridge',x:-72,z:5,yaw:Math.PI},
  {id:'east',name:'East Road',x:76,z:5,yaw:Math.PI},
  {id:'lots',name:'Home Lots',x:5,z:76,yaw:-Math.PI/2},
  {id:'coast',name:'Fishing Village',x:5,z:122,yaw:-Math.PI/2},
  {id:'farm',name:'Farm Zone',x:104,z:9,yaw:Math.PI},
  {id:'events',name:'Events Area',x:-114,z:66,yaw:Math.PI/2}
];
export const busStopWorld=s=>({x:s.x+seabedFrame.x,z:s.z+seabedFrame.z});
export function nearestBusStop(player,range=3.4){
  let best=null,bd=range;
  for(const s of BUS_STOPS){const w=busStopWorld(s),d=Math.hypot(player.x-w.x,player.z-w.z);if(d<bd){bd=d;best=s;}}
  return best;
}

function sign(T,text){
  const c=document.createElement('canvas');c.width=512;c.height=120;const g=c.getContext('2d');
  g.fillStyle='#2f7fc4';g.beginPath();g.roundRect(4,4,504,112,30);g.fill();g.strokeStyle='#fff';g.lineWidth=7;g.stroke();
  g.fillStyle='#fff';g.font='bold 54px Georgia,serif';g.textAlign='center';g.textBaseline='middle';g.fillText(text,256,62);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
  const s=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true}));s.scale.set(3.4,.8,1);return s;
}

export function buildBusStops(T,group,groundHeight){
  const root=new T.Group();root.name='Bus stops';group.add(root);
  const std=(color,o={})=>new T.MeshStandardMaterial({color,roughness:.75,flatShading:true,...o});
  const wood=std('#8a5a38'),roof=std('#c0394f'),blue=std('#2f7fc4'),cream=std('#fff3dc');
  // a worn, sandy patch with a soft edge, so the shelter stands on trodden ground and not on a flat disc stuck on the grass
  const padCanvas=document.createElement('canvas');padCanvas.width=padCanvas.height=128;
  {const c=padCanvas.getContext('2d'),gr=c.createRadialGradient(64,64,8,64,64,63);gr.addColorStop(0,'rgba(214,196,160,.92)');gr.addColorStop(.62,'rgba(210,190,152,.78)');gr.addColorStop(1,'rgba(205,185,148,0)');c.fillStyle=gr;c.fillRect(0,0,128,128);}
  const padTex=new T.CanvasTexture(padCanvas);padTex.colorSpace=T.SRGBColorSpace;
  const padMat=new T.MeshStandardMaterial({map:padTex,transparent:true,depthWrite:false,roughness:1,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  for(const s of BUS_STOPS){
    const g=new T.Group();g.position.set(s.x,groundHeight(s.x,s.z),s.z);g.rotation.y=s.yaw;g.scale.setScalar(.62);
    const pad=new T.Mesh(new T.CircleGeometry(3.1,32),padMat);pad.rotation.x=-Math.PI/2;pad.position.y=.05;pad.renderOrder=2;g.add(pad);
    for(const sx of [-1.4,1.4]){const post=new T.Mesh(new T.BoxGeometry(.18,2.5,.18),wood);post.position.set(sx,1.3,-.6);g.add(post);}
    const top=new T.Mesh(new T.BoxGeometry(3.4,.18,1.8),roof);top.position.set(0,2.62,-.2);top.rotation.x=-.12;g.add(top);
    const back=new T.Mesh(new T.BoxGeometry(2.9,1.3,.08),std('#cfe6f2',{transparent:true,opacity:.55}));back.position.set(0,1.45,-.62);g.add(back);
    const pole=new T.Mesh(new T.CylinderGeometry(.07,.09,3.1,6),std('#556'));pole.position.set(2.2,1.55,.7);g.add(pole);
    const disc=new T.Mesh(new T.CylinderGeometry(.5,.5,.1,16),blue);disc.rotation.x=Math.PI/2;disc.position.set(2.2,3.2,.7);g.add(disc);
    const bus=new T.Mesh(new T.BoxGeometry(.5,.28,.04),cream);bus.position.set(2.2,3.2,.76);g.add(bus);
    const label=sign(T,s.name);label.position.set(2.2,4.4,.7);g.add(label);
    root.add(g);
  }
  return root;
}
