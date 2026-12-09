import * as T from './vendor/three.module.min.js';
import { createField } from './reef-field.js';
import { loadReefModel } from './reef-model-loader.js';

const pi=Math.PI;
function mesh(parent,shape,material,x,y,z){
  const object=new T.Mesh(shape,material);
  object.position.set(x,y,z);
  object.receiveShadow=true;
  parent.add(object);
  return object;
}
const block=(parent,material,x,y,z,w,h,d)=>mesh(parent,new T.BoxGeometry(w,h,d),material,x,y,z);
function disk(parent,material,x,y,z,r,height){
  return mesh(parent,new T.CylinderGeometry(r,r,height,32),material,x,y,z);
}
function raisedIsland(parent,material,width,length,height,y,corner=.8){
  const island=new T.Shape();
  const w=width/2,d=length/2;
  island.moveTo(-w,-d+corner);
  island.quadraticCurveTo(-w,-d,-w+corner,-d);
  island.lineTo(w-corner,-d);
  island.quadraticCurveTo(w,-d,w,-d+corner);
  island.lineTo(w,d-corner);
  island.quadraticCurveTo(w,d,w-corner,d);
  island.lineTo(-w+corner,d);
  island.quadraticCurveTo(-w,d,-w,d-corner);
  island.closePath();
  const floor=mesh(parent,new T.ExtrudeGeometry(island,{
    depth:height,bevelThickness:.17,bevelSize:.21,bevelSegments:2,curveSegments:12,steps:1
  }),material,0,y,0);
  floor.rotation.x=-pi/2;
  return floor;
}

const leafShape=new T.SphereGeometry(1,10,7);
const flowerShape=new T.SphereGeometry(1,10,7);
const stalkShape=new T.CylinderGeometry(.026,.036,.74,7);

function cropInstances(parent,kind,materials){
  const stems=new T.InstancedMesh(stalkShape,materials.stem,8);
  const leaves=new T.InstancedMesh(leafShape,materials.leaf,16);
  const moonlace=kind==='moonlace';
  const flowers=new T.InstancedMesh(flowerShape,moonlace?materials.petals:materials.kelp,moonlace?40:8);
  const dummy=new T.Object3D();
  function place(batch,index,x,y,z,sx,sy,sz,angle=0){
    dummy.position.set(x,y,z);
    dummy.scale.set(sx,sy,sz);
    dummy.rotation.set(0,0,angle);
    dummy.updateMatrix();
    batch.setMatrixAt(index,dummy.matrix);
  }
  for(let i=0;i<8;i++){
    const x=-.91+(i%4)*.61,z=-.39+Math.floor(i/4)*.73,h=.85+.16*Math.sin(i*4.5);
    place(stems,i,x,h*.37,z,1,h,1);
    for(const side of [-1,1]){
      place(leaves,i*2+Number(side>0),x+side*.112,h*.42,z,.088,.185,.032,side*-.72);
    }
    if(moonlace){
      for(let petal=0;petal<5;petal++){
        const angle=petal*2*pi/5;
        place(flowers,i*5+petal,x+.095*Math.cos(angle),h*.74,z+.095*Math.sin(angle),.093,.043,.078);
      }
    }else place(flowers,i,x,h*.73,z,.062,.153,.063,.24);
  }
  for(const batch of [stems,leaves,flowers])batch.computeBoundingSphere();
  parent.add(stems,leaves,flowers);
  return flowers;
}

// Model-space height of the plot tops in the Pearl Reef Sanctuary (measured from the file).
const sanctuaryPlotTop=.1186;
const plotScale=.29;

export function buildFarmIsland(scene,layout,materials){
  const {farmIsland,fieldPlots}=layout;
  const group=new T.Group();
  group.name='Pearl Reef Sanctuary (farm)';
  group.position.set(farmIsland.x,0,farmIsland.z);
  scene.add(group);
  const islandPlots=fieldPlots.filter(p=>!p.home);
  const field=createField(group,islandPlots,farmIsland,{overlay:false,scale:plotScale*farmIsland.scale/16});
  field.group.visible=false; // island plots are retired
  const groundY=.074; // where the plot tops sit in the game world
  const state={life:null,viewHeight:800,time:0,loaded:false};

  // Shown only if the model cannot load, so the farm still works.
  const fallback=new T.Group();
  fallback.name='Sanctuary fallback ground';
  const disk=new T.Mesh(new T.CylinderGeometry(1,1,.12,48),materials.limestone('#dca7b8'));
  disk.scale.set(farmIsland.ellipse.rx,1,farmIsland.ellipse.rz);
  disk.position.y=groundY-.06;
  disk.receiveShadow=true;
  fallback.add(disk);
  fallback.visible=false;
  group.add(fallback);

  // The Conch Shell Home: painted vertex colours, no texture. Its base is the rock garden around the door.
  if(layout.farmHome){
    const fh=layout.farmHome;
    loadReefModel('./environment/conch-shell-home.glb').then(({scene:home})=>{
      home.name='Conch Shell Home';
      home.scale.setScalar(fh.scale);
      home.rotation.y=fh.yaw||0;
      home.position.set(fh.x-farmIsland.x,groundY+.9*fh.scale-.12,fh.z-farmIsland.z);
      home.traverse(object=>{if(object.isMesh){object.castShadow=false;object.receiveShadow=true;if(object.material){object.material.color?.setScalar(.8);object.material.envMapIntensity=.45;object.material.roughness=.5;}}});
      group.add(home);
    }).catch(()=>{});
  }
  // The Homebase is just meadow: the Conch Shell Home and the plot beds sit straight on the grass (the town builds the meadow).
  state.loaded=true;

  return {group,
    update(tilesNow){field.update(tilesNow.slice(0,islandPlots.length));},
    setTargets(list){field.setTargets(list);},
    tick(dt,time){
      field.tick(dt,time);
      state.life?.update(time);
    },
    setViewHeight(pixels){
      state.viewHeight=pixels;
      state.life?.setViewHeight(pixels);
    },
    get loaded(){return state.loaded;}
  };
}

export function buildCottageRoom(scene,layout,materials,kitchen,wardrobe){
  const room=new T.Group();
  room.name='Sunpetal Cottage';
  room.position.set(layout.cottageRoom.x,0,layout.cottageRoom.z);
  room.visible=false;
  scene.add(room);
  room.attach(kitchen);
  room.attach(wardrobe);
  // Cozy wood cottage: plank floor, cream plaster with wainscot, trimmed windows with curtains, fairy lights.
  const std=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.8,metalness:0,...extra});
  const plaster=std('#f4e6cc'),wainscot=std('#e6c99a'),trim=std('#85553a'),trimDark=std('#6a4129'),curtain=std('#e8a49d'),curtainDark=std('#d58b86');
  const planks=['#9a7556','#a68262','#8f6c50','#ad896a'].map(c=>std(c,{roughness:.7}));
  const warmGlass=new T.MeshStandardMaterial({color:'#ffe2a8',emissive:'#ffb85c',emissiveIntensity:.75,roughness:.4});
  const gold=materials.gold;
  // Base slab and plank floor
  block(room,trimDark,0,-.1,.12,8.5,.2,6.6);
  for(let i=0;i<13;i++){
    const p=block(room,planks[i%4],0,-.009,-2.85+.5*i,8.0,.04,.485);
    p.receiveShadow=true;
  }
  // Back wall with wainscot, rail and baseboard
  block(room,plaster,0,1.47,-3.02,8.2,2.96,.18);
  block(room,wainscot,0,.55,-2.9,8.14,1.1,.08);
  block(room,trim,0,1.13,-2.86,8.2,.09,.12);
  block(room,trimDark,0,.1,-2.86,8.2,.2,.13);
  block(room,trim,0,2.95,-2.9,8.3,.14,.3);
  // Low side walls, timber with a cream cap
  for(const x of [-4.04,4.04]){
    block(room,trim,x,.33,-.72,.14,.66,4.59);
    block(room,plaster,x,.69,-.72,.2,.07,4.66);
  }
  // Windows with frames, mullions, sills, curtains and a golden glow
  for(const x of [-2.55,2.55]){
    block(room,warmGlass,x,1.83,-2.915,1.1,1.55,.04);
    block(room,trim,x,2.64,-2.86,1.42,.14,.14);
    block(room,trim,x,1.03,-2.86,1.42,.14,.14);
    block(room,trim,x-.64,1.83,-2.86,.14,1.75,.14);
    block(room,trim,x+.64,1.83,-2.86,.14,1.75,.14);
    block(room,trim,x,1.83,-2.84,.07,1.6,.07);
    block(room,trim,x,1.83,-2.84,1.1,.07,.07);
    block(room,trim,x,.96,-2.7,1.64,.08,.32);
    for(const side of [-1,1]){
      block(room,curtain,x+side*.86,1.88,-2.74,.34,1.95,.1);
      block(room,curtainDark,x+side*.76,1.88,-2.69,.07,1.95,.07);
      block(room,gold,x+side*.86,1.0,-2.69,.38,.05,.14);
    }
    block(room,trim,x,2.82,-2.7,2.0,.07,.12);
    const glow=new T.PointLight('#ffb870',3.2,7,2);glow.position.set(x,1.9,-2.2);room.add(glow);
  }
  // Frames on the wall between the windows
  for(const [x,y,w,h] of [[-.55,1.9,.46,.6],[.1,2.05,.5,.4],[.7,1.85,.42,.55]]){
    block(room,trim,x,y,-2.9,w+.1,h+.1,.05);
    block(room,std(['#f2c9c4','#bfd9c2','#f7e2a8'][Math.round((x+.55)*2.4)%3]),x,y,-2.87,w,h,.04);
  }
  // Fairy lights along the top of the wall
  const bulb=new T.MeshBasicMaterial({color:'#ffe39a'});
  for(let i=0;i<22;i++){
    const t=i/21,x=-3.9+t*7.8,y=2.78-Math.sin(t*pi)*.26;
    mesh(room,new T.SphereGeometry(.05,10,8),bulb,x,y,-2.73);
  }
  // A woven round rug and a small shelf on the left wall
  const rug=disk(room,std('#ecc7a8',{roughness:1}),0,.031,1.52,.95,.014);
  rug.scale.z=.58;
  const edge=mesh(room,new T.TorusGeometry(.89,.02,6,48),std('#c98a86',{roughness:1}),0,.045,1.52);
  edge.rotation.x=-pi/2;edge.scale.y=.58;
  const light=new T.PointLight('#ffd6b8',9,8,2);
  light.position.set(.1,3.08,1.04);
  room.add(light);
  return room;
}
