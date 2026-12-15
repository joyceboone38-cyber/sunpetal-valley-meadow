// Separate test scene for the Two Players Rig V4 playtest (not part of the game). Both players stand on the ground,
// sized the way the game sizes players (eye line at 1.12), next to the current Teal Braids player for comparison.
// Pick a clip to play it on both; "Walk around" moves them in a loop at the game's walking and running speeds so
// planted-foot sliding shows. The ground line under each foot reports how far the lowest foot vertex is from the floor.
import * as T from '../vendor/three.module.min.js';
import { loadReefModel } from '../reef-model-loader.js';

const W=()=>innerWidth,H=()=>innerHeight;
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setPixelRatio(Math.min(2,devicePixelRatio));renderer.setSize(W(),H());renderer.outputColorSpace=T.SRGBColorSpace;
renderer.shadowMap.enabled=true;document.body.prepend(renderer.domElement);
const scene=new T.Scene();scene.background=new T.Color('#cfe8f5');
const camera=new T.PerspectiveCamera(38,W()/H(),.05,200);
scene.add(new T.HemisphereLight('#ffffff','#b9a48f',1.6));
const sun=new T.DirectionalLight('#fff4e0',2.2);sun.position.set(3,6,4);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-4,right:4,top:4,bottom:-4});scene.add(sun);
const ground=new T.Mesh(new T.PlaneGeometry(60,60),new T.MeshStandardMaterial({color:'#bfe3a8',roughness:1}));
ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
const grid=new T.GridHelper(60,120,'#8fb87a','#a6cf92');grid.position.y=.002;scene.add(grid);
addEventListener('resize',()=>{renderer.setSize(W(),H());camera.aspect=W()/H();camera.updateProjectionMatrix();});

const info=document.getElementById('info'),ui=document.getElementById('ui');
const players=[];
// Same sizing rule as the game: scale so the eye line sits at 1.12.
function fit(model){
  model.updateMatrixWorld(true);
  const b=new T.Box3().setFromObject(model,true),c=b.getCenter(new T.Vector3()),h=b.max.y-b.min.y;
  const head=model.getObjectByName('Head');
  const eye=head?head.getWorldPosition(new T.Vector3()).y+h*.06-b.min.y:h*.87;
  model.position.set(-c.x,-b.min.y,-c.z);
  const pivot=new T.Group();pivot.add(model);pivot.scale.setScalar(1.12/eye);return pivot;
}
// Lowest skinned vertex this frame (world y), from the vertices that start lowest (the feet and shoes).
function footProbe(mesh){
  const pos=mesh.geometry.attributes.position,idx=[];
  const ys=[];for(let i=0;i<pos.count;i++)ys.push([pos.getY(i),i]);
  ys.sort((a,b)=>a[0]-b[0]);for(let k=0;k<Math.min(600,ys.length);k++)idx.push(ys[k][1]);
  const v=new T.Vector3();
  return ()=>{mesh.skeleton.update();let min=Infinity;for(const i of idx){mesh.getVertexPosition(i,v);v.applyMatrix4(mesh.matrixWorld);if(v.y<min)min=v.y;}return min;};
}
async function load(name,file,x,clipsFrom){
  const gltf=await loadReefModel(file);
  const pivot=fit(gltf.scene);pivot.position.x=x;scene.add(pivot);
  let skinned=null;gltf.scene.traverse(o=>{if(o.isSkinnedMesh){o.frustumCulled=false;o.castShadow=true;skinned??=o;}if(o.isMesh)o.castShadow=true;});
  const mixer=new T.AnimationMixer(gltf.scene);
  const p={name,pivot,mixer,clips:new Map((clipsFrom??gltf.animations).map(c=>[c.name,c])),probe:skinned?footProbe(skinned):null,home:x,low:0,worst:0,action:null};
  players.push(p);return p;
}
function play(p,name){
  const clip=p.clips.get(name);if(!clip)return false;
  const a=p.mixer.clipAction(clip);if(p.action&&p.action!==a){a.reset().play();p.action.crossFadeTo(a,.2,false);}else a.reset().play();
  p.action=a;p.worst=0;return true;
}
let clipName='Idle',walking=false,speed=0;
const [p1,p2]=await Promise.all([
  load('Player 1 · Curly Bun','./rig-v4/Player_1_Curly_Bun_Rig_V4.glb',-.75),
  load('Player 2 · Long Curls','./rig-v4/Player_2_Long_Curls_Rig_V4.glb',.75)
]);
// Current game player for size comparison (no animation).
loadReefModel('../characters/Sunpetal_Braids_Teal.glb').then(g=>{const pv=fit(g.scene);pv.position.set(2.2,0,-.4);g.scene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.frustumCulled=false;}});scene.add(pv);}).catch(()=>{});
const names=[...p1.clips.keys()];
function button(label,onClick,group){
  const b=document.createElement('button');b.textContent=label;b.dataset.group=group;
  b.addEventListener('click',()=>{onClick();for(const o of ui.querySelectorAll(`[data-group=${group}]`))o.setAttribute('aria-pressed',String(o===b));});
  ui.append(b);return b;
}
for(const n of names)button(n.replaceAll('_',' '),()=>{clipName=n;walking=false;for(const p of players){play(p,n);p.pivot.position.set(p.home,0,0);p.pivot.rotation.y=0;}},'clip').setAttribute('aria-pressed',String(n==='Idle'));
button('Walk around',()=>{walking='Walk';speed=2.6;for(const p of players)play(p,'Walk');},'clip');
button('Run around',()=>{walking='Run';speed=5.2;for(const p of players)play(p,'Run');},'clip');
for(const p of players)play(p,'Idle');

const clock=new T.Clock();let t=0;
renderer.setAnimationLoop(()=>{
  const dt=Math.min(.05,clock.getDelta());t+=dt;
  for(const p of players){
    p.mixer.update(dt);
    if(walking){ // the game moves the player; the clip stays in place
      const r=3.2,a=t*speed/r+(p===p1?0:Math.PI);
      p.pivot.position.set(Math.cos(a)*r,0,Math.sin(a)*r);p.pivot.rotation.y=-a;
    }
    p.pivot.updateMatrixWorld(true);
    if(p.probe){p.low=p.probe();if(Math.abs(p.low)>Math.abs(p.worst))p.worst=p.low;}
  }
  const focus=walking?new T.Vector3(0,.6,0):new T.Vector3(.4,.75,0);
  camera.position.set(focus.x+(walking?0:.2),walking?4.6:1.35,walking?7.5:4.3);camera.lookAt(focus);
  const cm=v=>(v*100).toFixed(1)+' cm';
  info.innerHTML=`<b>${walking?walking+' around (game moves them)':clipName.replaceAll('_',' ')}</b><br>`+players.map(p=>`${p.name}: lowest foot ${cm(p.low)} · worst this clip ${cm(p.worst)}`).join('<br>')+`<br><span style="opacity:.7">Right: current Teal Braids player for size. 0 cm = touching the ground.</span>`;
  renderer.render(scene,camera);
});
window.__rig={players,play:(n)=>{for(const p of players)play(p,n);clipName=n;walking=false;},walk:(m)=>{walking=m;speed=m==='Run'?5.2:2.6;for(const p of players)play(p,m);}};
