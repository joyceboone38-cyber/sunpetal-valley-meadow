import "./reef-save.js";
import * as T from './vendor/three.module.min.js';

import {editableVillageHome,seabedFrame,villageHomeIndex} from './reef-seabed-layout.js';
import {cottagePalette} from './reef-build-palette.js';
import {createStaticReefAssets,loadReefModel} from './reef-model-loader.js';
import {PRESET_HOMES,mirrorForLot} from './reef-build-presets.js';
import {furnitureById,furnitureRadius,buildFurniturePiece} from './reef-furniture.js';
import {OLD_LAYOUT} from './layout-switch.js';
import {HUB_LOT} from './hub-world.js';

const buildModels={
  wall:{file:'kenney/timber-wall',roughness:.91},
  door:{file:'kenney/timber-doorway',roughness:.91},
  window:{file:'kenney/timber-window',roughness:.91},
  roof:{file:'kenney/clay-gable',roughness:.93},
  planks:{file:'wood-planks',tint:'#efe1cc',roughness:.90},
  stone:{file:'mossy-border',tint:'#d4ddc5',roughness:.96},
  shelf:{file:'potion-shelf',tint:'#efe0ce',roughness:.86},
  // Grab3D (CC0): see environment/build/grab/LICENSE.txt
  awning:{file:'grab/awning',roughness:.9},
  chimney:{file:'grab/chimney',roughness:.9},
  pergola:{file:'grab/pergola',roughness:.9}
};

export const buildLot={
  x:seabedFrame.x+editableVillageHome.building.x,
  z:seabedFrame.z+editableVillageHome.building.z,
  size:16,cell:1,toward:Math.sign(Math.cos(editableVillageHome.building.yaw))||1,original:editableVillageHome.collisionId, // lot 3 faces the road like every other lot
  id:editableVillageHome.building.id,propertyId:editableVillageHome.building.id,y:0
};
// Cleared map: the Build Mode lot is the level pad east of her Player Home past the street arch, facing the north loop road (south).
if(!OLD_LAYOUT)Object.assign(buildLot,{x:seabedFrame.x+HUB_LOT.x,z:seabedFrame.z+HUB_LOT.z,y:HUB_LOT.y,toward:1});
// The build lot follows whichever home the player owns. Lot 3 keeps the original save slot.
const storageKey=()=>buildLot.id==='house-lot3'?'sunpetal-build-lot-v1':'sunpetal-build-lot-v1-'+buildLot.id;
export function retargetBuildLot(house){
  buildLot.id=buildLot.propertyId=house.id;
  buildLot.toward=Math.sign(Math.cos(house.yaw))||1;
  buildLot.x=seabedFrame.x+house.x;
  buildLot.z=seabedFrame.z+house.z;
  buildLot.original='forest-home-'+villageHomeIndex(house.id);
}
// World spots of placed kitchen pieces, so the game can offer Cook and Larder at them.
export const homeKitchen={stoves:[],fridges:[]};
// Every ground floor door of the player's home: where it is and whether it is shut. Tap it in the game to open or close it.
export const homeDoors=[];
const {size,cell}=buildLot;
// The avatar is small, so house furniture is drawn a little smaller than its catalog size.
const FURNITURE_SCALE=.85;
// Second story: floor-to-floor height and the length (in tiles) of a staircase.
export const STORY=2.6,STAIR_RUN=5;
const half=size*cell/2;
export const emptyLot=()=>({tiles:{},edges:{},items:{},roof:false,grid:16});

// Lots used to be 8 cells wide. Older saves move to the middle of the bigger 16-cell lot.
function upgradeLayout(layout){
  if(layout.grid===16)return layout;
  const shift=4,move=key=>key.split(',').map(Number).map(n=>n+shift).join(',');
  const next={...layout,grid:16,tiles:{},edges:{},items:{}};
  for(const [key,value] of Object.entries(layout.tiles))next.tiles[move(key)]=value;
  for(const [key,value] of Object.entries(layout.items))next.items[move(key)]=value;
  for(const [key,value] of Object.entries(layout.edges)){
    const [axis,i,j]=key.split(',');
    next.edges[axis+','+(+i+shift)+','+(+j+shift)]=value;
  }
  return next;
}
export function loadBuildLot(){
  try{
    const saved=JSON.parse(localStorage.getItem(storageKey()));
    if(saved?.version===1&&saved.layout?.tiles&&saved.layout?.edges&&saved.layout?.items)return upgradeLayout(saved.layout);
  }catch{}
  return null;
}

export function saveBuildLot(layout){
  localStorage.setItem(storageKey(),JSON.stringify({version:1,layout}));
}

// Joyce's furnished walk-in homes. When the lot holds one of these ready-made homes exactly as it came (not edited in Build Mode),
// the hand-modelled house stands there instead of the kit pieces: same garden and path, her walls, furniture, door and roof.
// Editing the home in Build Mode switches back to the kit version so every piece stays editable.
const HOME_MODELS={willowbend:'./environment/homes/Willow_Bend.glb','lilac-letter':'./environment/homes/Lilac_Letter.glb',honeyhill:'./environment/homes/Honey_Hill.glb'};
const homeModelCache=new Map();
const loadHomeModel=file=>{if(!homeModelCache.has(file))homeModelCache.set(file,loadReefModel(file));return homeModelCache.get(file);};
const sameStory=(a,b)=>{for(const k of ['tiles','edges','items']){const x=a?.[k]||{},y=b?.[k]||{};const kx=Object.keys(x);if(kx.length!==Object.keys(y).length)return false;
  for(const key of kx){const u=x[key],v=y[key];if(typeof u==='object'?(u?.kind!==v?.kind||(u?.rotation||0)!==(v?.rotation||0)):u!==v)return false;}}return true;};
function matchHomeModel(layout,size,toward){
  if(!layout||layout.up&&Object.keys(layout.up.tiles||{}).length)return null;
  for(const [id,file] of Object.entries(HOME_MODELS)){
    const preset=PRESET_HOMES.find(p=>p.id===id);if(!preset)continue;
    let want=preset.build(size);if(toward<0)want=mirrorForLot(want,size);
    if(sameStory(layout,want))return {id,file};
  }
  return null;
}
// Kick off the download early so the house is ready by the time she walks over.
export function preloadHomeModels(){for(const f of Object.values(HOME_MODELS))loadHomeModel(f).catch(()=>{});}

export function makeBuildLot(scene,{initialLayout=loadBuildLot(),onModelReady}={}){
  const group=new T.Group();
  group.name='Player-built home';
  group.position.set(buildLot.x,buildLot.y+.025,buildLot.z);
  scene.add(group);
  const materials=Object.fromEntries(Object.entries(cottagePalette)
    .map(([key,color])=>[key,new T.MeshStandardMaterial({color,roughness:.91})]));
  materials.lamp=new T.MeshBasicMaterial({color:0xffd98a});
  materials.bloom=new T.MeshStandardMaterial({color:0xff8fb8,roughness:.8});
  materials.bloom2=new T.MeshStandardMaterial({color:0xfff3c4,roughness:.8});
  materials.doorLeaf=new T.MeshStandardMaterial({color:cottagePalette.planks,roughness:.9});
  materials.shutter=new T.MeshStandardMaterial({color:'#7aa37a',roughness:.9});
  materials.awnA=new T.MeshStandardMaterial({color:'#d8738f',roughness:.9,side:T.DoubleSide});
  materials.awnB=new T.MeshStandardMaterial({color:'#fff6e8',roughness:.9,side:T.DoubleSide});
  materials.found=new T.MeshStandardMaterial({color:'#9a948a',roughness:.96});
  const sidingTex=(()=>{const c=document.createElement('canvas');c.width=64;c.height=64;const g=c.getContext('2d');
    g.fillStyle='#ffffff';g.fillRect(0,0,64,64);
    for(let r=0;r<4;r++){const y=r*16;g.fillStyle='#e4dccc';g.fillRect(0,y+13,64,3);g.fillStyle='#fffdf6';g.fillRect(0,y,64,2);g.fillStyle='#f0e9d8';for(let k=0;k<3;k++)g.fillRect((k*23+r*11)%64,y+3,1,9);}
    const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;return t;})();
  const sidingGeos=new Map();
  // Wall boards: a box whose texture coordinates follow real size, so boards stay the same width on every wall piece.
  function sidingGeo(w,h,d){
    const key=[w,h,d].map(v=>v.toFixed(3)).join('x');
    if(sidingGeos.has(key))return sidingGeos.get(key);
    const g=new T.BoxGeometry(w,h,d),pos=g.attributes.position,nor=g.attributes.normal,uv=g.attributes.uv,S=.64;
    for(let i=0;i<pos.count;i++){
      const nx=Math.abs(nor.getX(i)),ny=Math.abs(nor.getY(i));
      if(nx>.5)uv.setXY(i,pos.getZ(i)/S,pos.getY(i)/S);
      else if(ny>.5)uv.setXY(i,pos.getX(i)/S,pos.getZ(i)/S);
      else uv.setXY(i,pos.getX(i)/S,pos.getY(i)/S);
    }
    sidingGeos.set(key,g);return g;
  }
  {// A soft grey shingle-row texture; the roof colour tints it.
    const c=document.createElement('canvas');c.width=64;c.height=64;const g=c.getContext('2d');
    g.fillStyle='#ffffff';g.fillRect(0,0,64,64);
    for(let r=0;r<2;r++){const y=r*32;
      g.fillStyle='#e6e0e0';g.fillRect(0,y+26,64,6);
      g.fillStyle='#c9c0c0';g.fillRect(0,y+30,64,2);
      g.fillStyle='#d6cfcf';for(let k=0;k<2;k++)g.fillRect(((k*32)+(r?16:0))%64,y,2,26);}
    const tex=new T.CanvasTexture(c);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.colorSpace=T.SRGBColorSpace;
    materials.roofHip=new T.MeshStandardMaterial({color:cottagePalette.roof,roughness:.93,map:tex,side:T.DoubleSide});
  }
  materials.water=new T.MeshStandardMaterial({color:'#8fd0ea',roughness:.2});
  materials.flame=new T.MeshBasicMaterial({color:0xff9b3d});
  materials.wire=new T.LineBasicMaterial({color:0x3b2f2f});
  materials.glassArch=new T.MeshStandardMaterial({color:'#bfe0f2',roughness:.2});
  materials.glassGH=new T.MeshStandardMaterial({color:'#cfe8e4',roughness:.15,transparent:true,opacity:.42,side:T.DoubleSide});
  const greenDome=new T.CylinderGeometry(1,1,1,20,1,true,Math.PI/2,Math.PI);
  materials.window.transparent=true;
  materials.window.opacity=.62;
  materials.window.roughness=.25;
  const cube=new T.BoxGeometry();
  const gableProfile=new T.Shape();
  gableProfile.moveTo(-.5,0);
  gableProfile.lineTo(0,1);
  gableProfile.lineTo(.5,0);
  gableProfile.closePath();
  const gableGeometry=new T.ExtrudeGeometry(gableProfile,{depth:1,bevelEnabled:false});
  const cyl=new T.CylinderGeometry(1,1,1,14),cone=new T.ConeGeometry(1,1,10),ball=new T.SphereGeometry(1,8,6);
  const bulb=new T.SphereGeometry(.045,6,5),rim=new T.TorusGeometry(.3,.06,6,16),arcGeo=new T.TorusGeometry(.34,.035,6,16,Math.PI);
  let lightGeoms=[];
  const roofs=new T.Group();
  const structures=new T.Group();
  const upper=new T.Group();
  upper.position.y=STORY;
  group.add(structures,upper,roofs);
  const assets=createStaticReefAssets();
  const prototypes=new Map();
  let blockers=[];
  let ramps=[];
  let hasUp=false;
  let cur=structures,curLevel=0,wallPieces=[],wallMode='up';
  let layout=null;


  function cylM(x,y,z,r,h,material,parent){const m=new T.Mesh(cyl,materials[material]);m.position.set(x,y+h/2,z);m.scale.set(r,h,r);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
  function coneM(x,y,z,r,h,material,parent){const m=new T.Mesh(cone,materials[material]);m.position.set(x,y+h/2,z);m.scale.set(r,h,r);m.castShadow=true;parent.add(m);return m;}
  function ballM(x,y,z,r,material,parent){const m=new T.Mesh(ball,materials[material]);m.position.set(x,y,z);m.scale.setScalar(r);parent.add(m);return m;}
  // A little two-sided roof (no end gables), used on the well.
  function roofCap(parent,w,d,pt,y){
    const g=new T.Group();g.position.y=y;
    const r=w/2*Math.tan(pt),sl=w/2/Math.cos(pt);
    for(const side of [-1,1]){const panel=box(side*w/4,r/2,0,sl,.05,d,'roof',g);panel.rotation.z=-side*pt;}
    box(0,r+.02,0,.1,.05,d+.03,'roofShade',g);
    parent.add(g);
  }
  // Yard pieces drawn from simple shapes. Each returns its footprint {w,d} for collision (null = walk through).
  const yardProps={
    well(g){
      cylM(0,0,0,.33,.36,'found',g);cylM(0,.34,0,.26,.03,'water',g);
      const r=new T.Mesh(rim,materials.found);r.rotation.x=Math.PI/2;r.position.y=.37;g.add(r);
      for(const sx of [-1,1])box(sx*.32,.8,0,.07,.9,.07,'trim',g);
      box(0,1.17,0,.68,.05,.05,'trim',g);
      box(0,.95,0,.015,.4,.015,'trim',g);cylM(0,.7,0,.06,.1,'planks',g);
      roofCap(g,.95,.62,.6,1.22);
      return {w:.76,d:.76};
    },
    firepit(g){
      for(let k=0;k<8;k++){const a=k/8*Math.PI*2;const b=box(Math.cos(a)*.3,.07,Math.sin(a)*.3,.17,.14,.12,'found',g);b.rotation.y=-a;}
      for(const a of [.6,-.6]){const l=box(0,.1,0,.5,.07,.07,'trim',g);l.rotation.y=a;}
      coneM(0,.12,0,.1,.3,'flame',g);
      return {w:.76,d:.76};
    },
    picnic(g){
      box(0,.42,0,1.05,.05,.5,'planks',g);
      for(const sz of [-1,1])box(0,.25,sz*.4,1.05,.04,.17,'planks',g);
      for(const sx of [-1,1]){box(sx*.38,.21,0,.05,.42,.06,'trim',g);for(const sz of [-1,1])box(sx*.38,.12,sz*.4,.05,.24,.06,'trim',g);}
      return {w:1.05,d:.9};
    },
    arch(g){
      for(const sx of [-1,1])box(sx*.34,.8,0,.06,1.6,.06,'planks',g);
      const a=new T.Mesh(arcGeo,materials.planks);a.position.y=1.6;g.add(a);
      for(let k=0;k<=9;k++){const t=k*Math.PI/9;ballM(Math.cos(t)*.34,1.6+Math.sin(t)*.34,((k%3)-1)*.03,.075,k%3===0?'bloom':k%3===1?'bloom2':'green',g);}
      for(const sx of [-1,1])for(let k=0;k<4;k++)ballM(sx*.34,.35+k*.36,0,.065,k%2?'bloom2':'bloom',g);
      return null;
    },
    pergola(g){
      const fb=new T.Group();
      for(const sx of [-1,1])for(const sz of [-1,1])box(sx*1.3,.9,sz*1.0,.1,1.8,.1,'planks',fb);
      for(let k=-3;k<=3;k++)box(k*.4,1.8,0,.06,.06,2.1,'planks',fb);
      placeModel('pergola',fb,0,0,0,3.0,1.8,2.4,0,g,'contain');
      return null;
    },
    mailbox(g){
      box(0,.45,0,.06,.9,.06,'trim',g);box(0,.95,0,.22,.2,.34,'planter',g);box(.13,1.03,.05,.02,.14,.04,'bloom',g);
      return {w:.3,d:.3};
    },
    lamp(g){
      cylM(0,0,0,.1,.06,'trim',g);cylM(0,.06,0,.03,1.5,'trim',g);
      box(0,1.68,0,.2,.26,.2,'lamp',g);coneM(0,1.8,0,.16,.14,'trim',g);
      return {w:.22,d:.22};
    },
    vegbed(g){
      for(const sz of [-1,1])box(0,.12,sz*.3,.7,.24,.05,'planks',g);
      for(const sx of [-1,1])box(sx*.34,.12,0,.05,.24,.62,'planks',g);
      box(0,.14,0,.62,.2,.55,'trim',g);
      for(const sx of [-1,0,1])for(const sz of [-1,0,1])coneM(sx*.2,.24,sz*.18,.05,.16+((sx+sz+2)%2)*.05,'green',g);
      return {w:.72,d:.68};
    },
    lattice(g){
      for(const sx of [-1,1])box(sx*.36,.5,0,.05,1.0,.06,'base',g);
      box(0,.98,0,.75,.05,.06,'base',g);box(0,.06,0,.75,.05,.06,'base',g);
      for(let k=-3;k<=3;k++){for(const sg of [-1,1]){const d=box(k*.1,.52,0,.02,.9,.025,'base',g);d.rotation.z=sg*.62;}}
      return {w:.75,d:.1};
    },
    greenhouse(g){
      // A glass house with an arched roof: a low stone wall, white frame, curved glass and plants inside. Not enterable yet.
      const W=2.1,D=2.1,H=1.5,R=W/2;
      for(const sx of [-1,1])for(const sz of [-1,1]){box(sx*W/2,H/2,sz*D/2,.07,H,.07,'base',g);}
      box(0,.17,D/2,W,.34,.08,'found',g);box(0,.17,-D/2,W,.34,.08,'found',g);
      for(const sx of [-1,1])box(sx*W/2,.17,0,.08,.34,D,'found',g);
      const glass=materials.glassGH;
      // The front has a doorway you can walk through; glass panes sit either side of it.
      const gap=.8,pw=(W-gap)/2,pc=gap/2+pw/2;
      for(const sg of [-1,1])box(sg*pc,H/2+.17,D/2,pw-.05,H-.34,.02,'glassGH',g);
      box(0,H/2+.17,-D/2,W-.1,H-.34,.02,'glassGH',g);
      for(const sx of [-1,1])box(sx*W/2,H/2+.17,0,.02,H-.34,D-.1,'glassGH',g);
      for(const sg of [-1,1])box(sg*gap/2,.85,D/2+.02,.06,1.7,.07,'base',g);
      box(0,1.72,D/2+.02,gap+.06,.07,.07,'base',g);
      box(0,.02,0,W-.08,.04,D-.08,'planks',g);
      // arched roof: curved glass plus ribs
      const dome=new T.Mesh(greenDome,glass);dome.rotation.x=Math.PI/2;dome.scale.set(R,D,R*.55);dome.position.y=H;g.add(dome);
      for(const z of [-D/2,-D/6,D/6,D/2]){
        const N=12;
        for(let k=0;k<N;k++){
          const a0=Math.PI*k/N,a1=Math.PI*(k+1)/N,am=(a0+a1)/2;
          const x=Math.cos(am)*R,y=H+Math.sin(am)*R*.55;
          const len=Math.hypot(Math.cos(a1)*R-Math.cos(a0)*R,Math.sin(a1)*R*.55-Math.sin(a0)*R*.55)+.02;
          const seg=box(x,y,z,len,.05,.05,'base',g);seg.rotation.z=Math.atan2(Math.sin(a1)*.55-Math.sin(a0)*.55,Math.cos(a1)-Math.cos(a0));
        }
      }
      box(0,H+R*.55+.02,0,.05,.05,D+.04,'base',g);
      // plants and a little table inside
      for(const [px,pz,r,m] of [[-.6,-.5,.2,'green'],[.55,-.55,.22,'green'],[-.55,.3,.17,'bloom'],[.1,-.6,.16,'bloom2'],[.62,.35,.2,'green']])ballM(px,.34+r*.6,pz,r,m,g);
      box(0,.4,.05,.6,.05,.4,'table',g);for(const dx of [-.25,.25])for(const dz of [-.15,.15])box(dx,.2,.05+dz,.04,.4,.04,'trim',g);
      // Solid walls with the doorway left open.
      return {w:W,d:D,walls:[[0,-D/2,W,.12],[-W/2,0,.12,D],[W/2,0,.12,D],[-(gap/2+pw/2),D/2,pw,.12],[gap/2+pw/2,D/2,pw,.12]]};
    },
  };

  function box(x,y,z,w,h,d,material,parent=cur){
    const mesh=new T.Mesh(cube,materials[material]);
    mesh.position.set(x,y,z);
    mesh.scale.set(w,h,d);
    mesh.receiveShadow=true;
    parent.add(mesh);
    return mesh;
  }

  function solid(x,z,w,d){
    blockers.push([x,z,w/2+.13,d/2+.13,curLevel]);
  }

  function loadBuildModel(kind){
    if(!prototypes.has(kind)){
      const {file,tint,roughness}=buildModels[kind];
      const color=tint?new T.Color(tint):null;
      const load=assets.load('./environment/build/'+file+'.glb').then(({scene:model})=>{
        const styled=new Set();
        model.traverse(object=>{
          if(!object.isMesh)return;
          object.receiveShadow=true;
          for(const material of Array.isArray(object.material)?object.material:[object.material]){
            if(styled.has(material))continue;
            styled.add(material);
            if(color)material.color?.multiply(color);
            if(material.isMeshStandardMaterial){
              material.roughness=roughness;
              material.roughnessMap=null;
              material.metalness=0;
              material.metalnessMap=null;
              if(material.normalMap)material.normalScale.multiplyScalar(.38);
            }
          }
        });
        const dimensions=new T.Box3().setFromObject(model).getSize(new T.Vector3());
        return {model,dimensions};
      }).catch(error=>{
        prototypes.delete(kind);
        throw error;
      });
      prototypes.set(kind,load);
    }
    return prototypes.get(kind);
  }

  // fit: 'stretch' fills the box on every axis (floor tiles and roofs that must meet exact edges),
  // 'span' matches the width only and keeps the model's own proportions (edge pieces),
  // 'contain' scales every axis by one number so the model fits inside the box without distortion (props).
  const tintMats=new Map();
  function placeModel(kind,fallback,x,y,z,width,height,depth,rotation=0,parent=cur,fit='stretch',tint=null,mul=null){
    const position=new T.Group();
    position.position.set(x,y,z);
    position.rotation.y=rotation;
    position.add(fallback);
    parent.add(position);
    loadBuildModel(kind).then(({model,dimensions})=>{
      if(!position.parent)return;
      const instance=model.clone();
      instance.name=buildModels[kind].file;
      if(tint){
        if(!tintMats.has(tint))tintMats.set(tint,new T.MeshStandardMaterial({color:tint,roughness:.93}));
        instance.traverse(o=>{if(o.isMesh)o.material=tintMats.get(tint);});
      }
      if(mul){
        const c=new T.Color(mul);
        instance.traverse(o=>{if(!o.isMesh)return;const one=m=>{const k=m.clone();k.color.multiply(c);return k;};o.material=Array.isArray(o.material)?o.material.map(one):one(o.material);});
      }
      if(fit==='contain'){const k=Math.min(width/dimensions.x,height/dimensions.y,depth/dimensions.z);instance.scale.setScalar(k);}
      else if(fit==='span')instance.scale.setScalar(width/dimensions.x);
      else instance.scale.set(width/dimensions.x,height/dimensions.y,depth/dimensions.z);
      position.remove(fallback);
      position.add(instance);
      onModelReady?.();
    }).catch(()=>{ /* Keep the placement preview if the model is unavailable. */ });
  }

  // Wooden stairs that climb one story over STAIR_RUN tiles, along the holder's +z.
  function buildStairs(holder){
    const steps=14,length=STAIR_RUN*cell,run=length/steps;
    for(let k=0;k<steps;k++){
      const h=(k+1)*STORY/steps;
      box(0,h/2,-cell/2+run*(k+.5),cell*.86,h,run,'planks',holder);
    }
    const angle=Math.atan2(STORY,length),span=Math.hypot(STORY,length);
    for(const side of [-1,1]){
      const rail=box(side*cell*.45,STORY/2+.85,-cell/2+length/2,.05,.05,span,'trim',holder);
      rail.rotation.x=-angle;
      for(let k=0;k<=4;k++){
        const t=k/4,pz=-cell/2+t*length,py=t*STORY;
        box(side*cell*.45,py+.42,pz,.045,.84,.045,'trim',holder);
      }
    }
  }

  // Draw one story (tiles, walls, furniture) into `parent`. Returns the occupied (non-path) cells.
  function renderStory(story,parent,level,next){
    cur=parent;curLevel=level;
    const occupied=[];
    for(const [key,kind] of Object.entries(story.tiles)){
      const [x,z]=key.split(',').map(Number);
      if(kind!=='path')occupied.push([x,z]);
      if(level===1&&kind!=='path')box(x*cell-half+cell/2,-.085,z*cell-half+cell/2,cell+.01,.14,cell+.01,'wall');
      if(kind==='planks'){
        const fallback=box(0,.025,0,cell,.05,cell,'floor');
        placeModel(kind,fallback,(x+.5)*cell-half,0,(z+.5)*cell-half,cell,.053,cell);
        continue;
      }
      box(x*cell-half+cell/2,kind==='path'?.004:.02,z*cell-half+cell/2,cell,
        kind==='path'?.025:.065,cell,kind==='path'?'path':'floor');
    }
    if(level===1){
      // Posts under any part of the floor that hangs out past the walls below (balconies).
      const corners=new Set();
      for(const [i,j] of occupied){
        for(const [ci,cj] of [[i,j],[i+1,j],[i,j+1],[i+1,j+1]]){
          const around=[[ci-1,cj-1],[ci,cj-1],[ci-1,cj],[ci,cj]];
          const touchesGround=around.some(([a,b])=>next.tiles[a+','+b]&&next.tiles[a+','+b]!=='path');
          const [pa,pb,pc,pd]=around.map(([a,b])=>occupied.some(([u,v])=>u===a&&v===b));
          const count=[pa,pb,pc,pd].filter(Boolean).length;
          const straight=count===4||(count===2&&((pa&&pb)||(pc&&pd)||(pa&&pc)||(pb&&pd)));
          if(!touchesGround&&!straight)corners.add(ci+','+cj);
        }
      }
      for(const key of corners){const [ci,cj]=key.split(',').map(Number);box(ci*cell-half,-STORY/2-.01,cj*cell-half,.09,STORY,.09,'trim');}
    }
    const occ=new Set(occupied.map(([a,b])=>a+','+b));
    const backRow=occupied.length?Math.max(...occupied.map(([,z])=>z))+1:-1;
    // +1 when the +normal side of an edge is outdoors, -1 when the other side is.
    const outward=(axis,gx,gz)=>{
      const a=axis==='h'?gx+','+(gz-1):(gx-1)+','+gz,b=gx+','+gz;
      const oa=occ.has(a),ob=occ.has(b);
      if(oa&&!ob)return 1;
      if(ob&&!oa)return -1;
      return (axis==='h'?gz:gx)>=size/2?1:-1;
    };
    // A striped awning. The Grab3D model loads in over a simple striped fallback; the color tints the stripes.
    const awning=(parent,s,y,w,len=.7)=>{
      const g=new T.Group();
      const h=len*.62;
      g.position.set(0,h,s*(.02-len/2));
      g.rotation.x=s*.5;
      const n=5,sw=w/n;
      for(let k=0;k<n;k++){
        const m=k%2?'awnB':'awnA',cx=(k-(n-1)/2)*sw;
        box(cx,0,s*len/2,sw,.035,len,m,g);
        box(cx,-.06,s*len,sw,.12,.03,m,g);
      }
      placeModel('awning',g,0,y-h,s*(.07+len/2),w,h,len,s>0?0:Math.PI,parent,'stretch',null,next.awningColor||null);
    };
    for(const [key,kind] of Object.entries(story.edges)){
      const [axis,gridX,gridZ]=key.split(',');
      const horizontal=axis==='h';
      const x=(+gridX+(horizontal?.5:0))*cell-half;
      const z=(+gridZ+(horizontal?0:.5))*cell-half;
      const rotation=horizontal?0:Math.PI/2;
      // Every edge piece lives in its own group so Cutaway and Walls down can lower it.
      const eg=new T.Group();
      parent.add(eg);
      {const o=outward(axis,+gridX,+gridZ);wallPieces.push({g:eg,nx:horizontal?0:o,nz:horizontal?o:0,x,z,low:kind!=='fence'&&kind!=='stone'});}
      const section=new T.Group();
      const segment=(along,y,len,height,material,depth=.11)=>{
        if(material==='wall'&&next.siding){const m=new T.Mesh(sidingGeo(len,height,depth),materials.wall);m.position.set(along,y,0);m.receiveShadow=true;section.add(m);return m;}
        return box(along,y,0,len,height,depth,material,section);
      };
      if(kind==='stone'){
        const fallback=box(0,.14,0,cell,.28,.15,'green',section);
        placeModel(kind,fallback,x,0,z,cell,.28,.15,rotation,eg,'span');
        solid(x,z,horizontal?cell:.15,horizontal?.15:cell);
      }else if(kind==='fence'){
        for(const offset of [-cell*.39,0,cell*.39])segment(offset,.34,.082,.68,'fence');
        segment(0,.23,cell,.07,'trim');
        segment(0,.46,cell,.07,'trim');
        section.position.set(x,0,z);
        section.rotation.y=rotation;
        eg.add(section);
        solid(x,z,horizontal?cell:.11,horizontal?.11:cell);
      }else{
        // Heartopia-style walls: smooth painted panels with a white baseboard and crown, white window and door frames.
        const width=cell+.015;
        const depth=.14,trimDepth=.18;
        const finish=()=>{
          segment(0,.08,width,.16,'base',trimDepth);
          segment(0,2.08,width,.08,'base',trimDepth+.02);
        };
        if(kind==='door'){
          const jambWidth=cell*.125;
          for(const side of [-1,1]){
            const offset=side*(cell-jambWidth)/2;
            segment(offset,1.05,jambWidth,2.1,'base',trimDepth);
            // the jamb blocks only its own width (no extra padding), so the opening stays wide enough to walk through comfortably
            blockers.push([x+(horizontal?offset:0),z+(horizontal?0:offset),horizontal?jambWidth/2:trimDepth/2+.13,horizontal?trimDepth/2+.13:jambWidth/2,curLevel]);
          }
          segment(0,1.99,cell,.23,'wall',depth);
          segment(0,1.90,cell,.075,'base',trimDepth);
          segment(0,2.08,width,.08,'base',trimDepth+.02);
          const dk=level+':'+key,shut=!!next.doorsClosed?.[dk];
          if(level===0)homeDoors.push({key:dk,x:buildLot.x+x,z:buildLot.z+z,closed:shut});
          if(shut){
            // A shut door fills the doorway with a panelled leaf and a knob, and blocks the way until it is opened.
            box(0,.93,0,cell-.1,1.86,.05,'doorLeaf',section);
            box(0,1.35,.03,cell*.62,.5,.02,'base',section);box(0,.55,.03,cell*.62,.62,.02,'base',section);
            box(cell*.3,.95,.045,.05,.05,.04,'trim',section);
            solid(x,z,horizontal?cell:.11,horizontal?.11:cell);
          }else{
            // An open door leaf swung back against the jamb, so a doorway reads as a door.
            const leaf=new T.Group();
            const panel=box(0,0,0,cell*.78,1.86,.045,'doorLeaf',leaf);
            panel.position.set(cell*.39,.93,0);
            box(cell*.62,.95,.03,.05,.05,.04,'trim',leaf);
            leaf.position.set(-cell*.43,0,.07);
            leaf.rotation.y=-1.25;
            section.add(leaf);
          }
        }else if(kind==='window'){
          segment(0,.4,width,.8,'wall',depth);
          segment(0,1.92,width,.36,'wall',depth);
          segment(0,1.27,cell*.8,.94,'window',.035);
          const frameW=.06;
          for(const side of [-1,1])segment(side*cell*.4,1.27,frameW,.98,'base',.17);
          segment(0,1.77,cell*.86,frameW,'base',.17);
          segment(0,.79,cell*.86,frameW,'base',.17);
          segment(0,1.27,.035,.94,'base',.15);
          segment(0,1.27,cell*.8,.035,'base',.15);
          segment(0,.76,cell+.08,.05,'base',.26);
          if(!next.arch){segment(0,1.84,cell*.96,.07,'base',.24);segment(0,1.9,cell*.8,.05,'base',.2);}
          else{const o2=outward(axis,+gridX,+gridZ);const cap=new T.Mesh(greenDome,materials.glassArch);cap.rotation.x=Math.PI/2;cap.scale.set(cell*.4,.06,cell*.42);cap.position.set(0,1.74,o2*.095);section.add(cap);const ring=new T.Mesh(arcGeo,materials.base);ring.scale.set(cell*.4/.34*1.12,cell*.42/.34*1.12,2.2);ring.position.set(0,1.74,o2*.1);section.add(ring);segment(0,1.74,cell*.96,.04,'base',.2);}
          finish();
        }else{
          segment(0,1.05,width,2.1,'wall',depth);
          finish();
        }
        const out=outward(axis,+gridX,+gridZ);
        if(next.stoneBase&&level===0&&kind!=='door')segment(0,.17,width,.34,'found',trimDepth+.06);
        if(kind==='window'){
          if(next.shutters)for(const side of [-1,1])box(side*(cell*.43+.09),1.27,out*.12,.14,1.0,.05,'shutter',section);
          if(next.boxes){
            box(0,.7,out*.2,cell*.84,.16,.2,'planter',section);
            box(0,.79,out*.2,cell*.76,.04,.15,'green',section);
            for(let k=0;k<5;k++)box(-cell*.33+k*cell*.165,.85,out*.2+(k%2?.03:-.03),.1,.1,.1,k%2?'bloom':'bloom2',section);
          }
          if(next.awning)awning(section,out,1.95,cell*1.1,.5);
        }
        if(kind==='door'&&next.awning&&!(level===0&&next.porch&&horizontal&&+gridZ===backRow))awning(section,out,2.2,cell*1.5);
        if(kind!=='door')solid(x,z,horizontal?cell-.26:trimDepth,horizontal?trimDepth:cell-.26);   // wall pieces meet end to end, so a doorway keeps its full width
        section.position.set(x,0,z);
        section.rotation.y=rotation;
        eg.add(section);
      }
    }
    for(const [key,item] of Object.entries(story.items)){
      const [i,j]=key.split(',').map(Number);
      const x=(i+.5)*cell-half,z=(j+.5)*cell-half;
      const rotated=item.rotation%2===1;
      if(item.kind.startsWith('f:')){
        const piece=furnitureById[item.kind.slice(2)];
        if(piece){
          const holder=buildFurniturePiece(piece);
          holder.position.set(x,.054,z);
          holder.scale.setScalar(FURNITURE_SCALE);
          holder.rotation.y=item.rotation*Math.PI/2;
          parent.add(holder);
          if(/stove/i.test(piece.id))homeKitchen.stoves.push({x:buildLot.x+x,z:buildLot.z+z,level});
          else if(/fridge/i.test(piece.id))homeKitchen.fridges.push({x:buildLot.x+x,z:buildLot.z+z,level});
          const half=Math.min(furnitureRadius(piece),1.1)*.85*FURNITURE_SCALE;
          if(!/^(rug|floor)/i.test(piece.id)&&!piece.parts.some(p=>/rug|floor/i.test(p.file)))solid(x,z,half,half);
        }
        continue;
      }
      if(item.kind==='p:stairs'){
        if(level===0){
          const r=((item.rotation%4)+4)%4,dx=Math.round(Math.sin(r*Math.PI/2)),dz=Math.round(Math.cos(r*Math.PI/2));
          const holder=new T.Group();
          holder.position.set(x,.054,z);
          holder.rotation.y=r*Math.PI/2;
          parent.add(holder);
          buildStairs(holder);
          ramps.push({x,z,dx,dz});
          curLevel=2;
          // Rails keep you on the stairs, and the top end is closed for people walking underneath.
          for(let k=0;k<STAIR_RUN;k++)for(const side of [-1,1]){
            const cx=x+dx*k*cell+dz*side*(cell/2+.03),cz=z+dz*k*cell-dx*side*(cell/2+.03);
            solid(cx,cz,dz?.04:cell,dz?cell:.04);
          }
          curLevel=0;
          const ex=x+dx*(STAIR_RUN*cell-cell/2+.1),ez=z+dz*(STAIR_RUN*cell-cell/2+.1);
          solid(ex,ez,dz?cell:.02,dz?.02:cell);
        }
        continue;
      }
      if(item.kind.startsWith('p:')){
        const make=yardProps[item.kind.slice(2)];
        if(make){
          const holder=new T.Group();
          holder.position.set(x,.054,z);
          holder.rotation.y=item.rotation*Math.PI/2;
          const foot=make(holder);
          parent.add(holder);
          if(foot?.walls){
            const th=(item.rotation%4)*Math.PI/2,c=Math.cos(th),sn=Math.sin(th);
            for(const [dx,dz,w,d] of foot.walls)solid(x+dx*c+dz*sn,z-dx*sn+dz*c,rotated?d:w,rotated?w:d);
          }else if(foot)solid(x,z,rotated?foot.d:foot.w,rotated?foot.w:foot.d);
        }
        continue;
      }
      if(item.kind==='shelf'){
        const fallback=box(0,.38,0,.66,.76,.25,'table');
        placeModel(item.kind,fallback,x,.054,z,.66,.78,.25,item.rotation*Math.PI/2,parent,'contain');
        solid(x,z,rotated?.25:.66,rotated?.66:.25);
        continue;
      }
      if(item.kind==='planter'){
        box(x,.12,z,.61,.25,.52,'planter');
        box(x,.29,z,.48,.11,.40,'green');
      }else{
        box(x,.58,z,rotated?.48:.63,.10,rotated?.63:.48,'table');
        for(const dx of [-.18,.18])for(const dz of [-.16,.16])box(x+dx,.28,z+dz,.075,.56,.075,'trim');
      }
      solid(x,z,.60,.53);
    }
    return occupied;
  }

  let homeModelToken=0;
  function placeHomeModel(model,next){
    const token=++homeModelToken,seen=layout;
    // where the kit would put the front door: that is where her model's door goes
    const toward=buildLot.toward;
    const doorKey=Object.keys(next.edges).filter(k=>next.edges[k]==='door'&&k[0]==='h').sort((a,b)=>toward*(+b.split(',')[2]-+a.split(',')[2]))[0];
    if(!doorKey)return;
    const [,di,dj]=doorKey.split(',').map(Number),doorX=(di+.5)*cell-half,doorZ=dj*cell-half;
    const dk='0:'+doorKey,shut=!!next.doorsClosed?.[dk];
    homeDoors.push({key:dk,x:buildLot.x+doorX,z:buildLot.z+doorZ,closed:shut});
    loadHomeModel(model.file).then(({scene:src})=>{
      if(token!==homeModelToken||layout!==seen)return;
      const meta=src.userData?.sunpetalHome||src.children[0]?.userData?.sunpetalHome;if(!meta)return;
      const yaw=toward>0?0:Math.PI,sgn=toward>0?1:-1;
      const ox=doorX-sgn*meta.door.x,oz=doorZ-sgn*meta.door.front;
      const toLot=(x,z)=>[ox+sgn*x,oz+sgn*z];
      const home=src.clone(true);home.name='Modelled home '+model.id;
      home.position.set(ox,0,oz);home.rotation.y=yaw;
      home.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
      // the roof (and ceiling) lifts off while she is inside, like the kit roof
      const roofPart=home.getObjectByName('Roof');
      if(roofPart){const holder=new T.Group();holder.position.copy(home.position);holder.rotation.y=yaw;roofPart.removeFromParent();holder.add(roofPart);roofs.add(holder);}
      // outer walls drop low on the side facing the camera so she stays in view indoors
      const normals={N:[0,-1],S:[0,1],W:[-1,0],E:[1,0]};
      for(const [side,[nx,nz]] of Object.entries(normals)){
        const g=home.getObjectByName('Wall_'+side);if(!g)continue;
        const sh=meta.shell,cx=side==='W'?sh.x0:side==='E'?sh.x1:0,cz=side==='N'?sh.z0:side==='S'?sh.z1:0;
        const [wx,wz]=toLot(cx,cz);
        wallPieces.push({g,nx:sgn*nx,nz:sgn*nz,x:wx,z:wz,low:true});
      }
      // the front door: open swings in on its hinge, shut fills the doorway and blocks it
      const hinge=home.getObjectByName('LeftHinge');
      if(hinge)hinge.rotation.set(0,shut?0:-Math.PI/2,0);
      structures.add(home);
      const pad=.12;
      for(const [x,z,hw,hd] of meta.walls){const [lx,lz]=toLot(x,z);blockers.push([lx,lz,hw+pad,hd+pad,0]);}
      for(const [x,z,hw,hd] of meta.furniture){const [lx,lz]=toLot(x,z);blockers.push([lx,lz,hw+.06,hd+.06,0]);}
      if(shut)blockers.push([doorX,doorZ,meta.door.width/2+.1,.12,0]);
      for(const [x,z] of meta.stoves){const [lx,lz]=toLot(x,z);homeKitchen.stoves.push({x:buildLot.x+lx,z:buildLot.z+lz,level:0});}
      for(const [x,z] of meta.fridges){const [lx,lz]=toLot(x,z);homeKitchen.fridges.push({x:buildLot.x+lx,z:buildLot.z+lz,level:0});}
      onModelReady?.();
    }).catch(e=>console.warn('home model unavailable',e));
  }
  function set(next){
    layout=next;
    materials.wall.color.set(next?.wallColor||cottagePalette.wall);
    materials.wall.map=next?.siding?sidingTex:null;materials.wall.needsUpdate=true;
    materials.roof.color.set(next?.roofColor||cottagePalette.roof);
    materials.roofHip.color.set(next?.roofColor||cottagePalette.roof);
    materials.roofShade.color.set(next?.roofColor?new T.Color(next.roofColor).multiplyScalar(.78):cottagePalette.roofShade);
    materials.base.color.set(next?.trimColor||cottagePalette.base);
    materials.doorLeaf.color.set(next?.doorColor||cottagePalette.planks);
    materials.shutter.color.set(next?.shutterColor||'#7aa37a');
    materials.awnA.color.set(next?.awningColor||'#d8738f');
    for(const g of lightGeoms)g.dispose();
    lightGeoms=[];
    structures.clear();
    upper.clear();
    homeKitchen.stoves.length=0;homeKitchen.fridges.length=0;homeDoors.length=0;
    roofs.clear();
    blockers=[];
    ramps=[];
    wallPieces=[];
    hasUp=!!(next?.up&&Object.keys(next.up.tiles||{}).some(k=>next.up.tiles[k]!=='path'));
    group.visible=!!next;
    if(!next)return;
    const model=matchHomeModel(next,size,buildLot.toward);
    // With a modelled home, the kit draws only the garden and paths; the house itself comes from the model.
    const houseTiles=model?new Set(Object.keys(next.tiles).filter(k=>next.tiles[k]!=='path')):null;
    const story=model?{tiles:Object.fromEntries(Object.entries(next.tiles).filter(([k])=>!houseTiles.has(k))),edges:{},
      items:Object.fromEntries(Object.entries(next.items).filter(([k])=>!houseTiles.has(k)))}:{tiles:next.tiles,edges:next.edges,items:next.items};
    const occupied=renderStory(story,structures,0,model?{...next,roof:false}:next);
    if(model)placeHomeModel(model,next);
    cur=structures;curLevel=0;
    const upOcc=hasUp?renderStory(next.up,upper,1,next):[];
    cur=structures;curLevel=0;
    if(occupied.length){
      const xs=occupied.map(([x])=>x),zs=occupied.map(([,z])=>z);
      const left=Math.min(...xs),right=Math.max(...xs)+1;
      const front=Math.min(...zs),back=Math.max(...zs)+1;
      // The roof sits on the top story. Ground cells outside it get a flat roof of their own.
      const topCells=upOcc.length?upOcc:occupied,topBase=upOcc.length?STORY:0;
      const tl=Math.min(...topCells.map(([a])=>a)),tr=Math.max(...topCells.map(([a])=>a))+1;
      const tf=Math.min(...topCells.map(([,b])=>b)),tb=Math.max(...topCells.map(([,b])=>b))+1;
      const x=(tl+tr)*cell/2-half,z=(tf+tb)*cell/2-half;
      const OV=.62;// roof overhang: .31 m past each wall, so the eaves shade the walls like a cottage roof
      const width=(tr-tl)*cell+OV,depth=(tb-tf)*cell+OV;
      const eave=2.08+topBase;
      if(upOcc.length&&next.roof){
        const covered=new Set(upOcc.map(([a,b])=>a+','+b));
        const stairCells=new Set();
        for(const r of ramps)for(let k=0;k<STAIR_RUN;k++){
          stairCells.add(Math.floor((r.x+r.dx*k*cell+half)/cell)+','+Math.floor((r.z+r.dz*k*cell+half)/cell));
        }
        for(const [a,b] of occupied){
          if(covered.has(a+','+b)||stairCells.has(a+','+b))continue;
          box((a+.5)*cell-half,2.14,(b+.5)*cell-half,cell+.16,.1,cell+.16,'roofShade',roofs);
        }
      }
      const pitch=.43;
      const rise=width/2*Math.tan(pitch);
      const slope=width/2/Math.cos(pitch);
      // A small gable (ridge along z) used for the porch and the dormers.
      const smallGable=(parent,w,d,pt,inset)=>{
        const r=w/2*Math.tan(pt),sl=w/2/Math.cos(pt);
        for(const side of [-1,1]){
          const panel=box(side*w/4,r/2,0,sl,.08,d,'roof',parent);
          panel.rotation.z=-side*pt;
          const gable=new T.Mesh(gableGeometry,materials.wall);
          gable.position.set(0,0,side*(d-inset)/2-.04);
          gable.scale.set(w-inset,r,.08);
          parent.add(gable);
        }
        box(0,r+.02,0,.12,.08,d+.04,'roofShade',parent);
        return r;
      };
      if(next.roof){
        if(next.roofStyle==='hip'){
          // Four sloping sides. The ridge runs along the longer side.
          const h=Math.min(width,depth)/2*Math.tan(pitch);
          const long=depth>=width,L=Math.abs(depth-width);
          const a=[-width/2,0,-depth/2],b=[width/2,0,-depth/2],c=[width/2,0,depth/2],e=[-width/2,0,depth/2];
          const r1=long?[0,h,-L/2]:[-L/2,h,0],r2=long?[0,h,L/2]:[L/2,h,0];
          const faces=long?[[e,c,r2],[b,a,r1],[a,e,r2,r1],[c,b,r1,r2]]:[[a,e,r1],[c,b,r2],[b,a,r1,r2],[e,c,r2,r1]];
          const pts=[];
          for(const f of faces){pts.push(...f[0],...f[1],...f[2]);if(f.length===4)pts.push(...f[0],...f[2],...f[3]);}
          const geometry=new T.BufferGeometry();
          geometry.setAttribute('position',new T.Float32BufferAttribute(pts,3));
          geometry.computeVertexNormals();
          // Shingle rows: rows run level around every slope, so v follows height and u follows x+z.
          const uv=[];for(let k=0;k<pts.length;k+=3)uv.push((pts[k]+pts[k+2])/.5,pts[k+1]/Math.sin(pitch)/.2);
          geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
          const hip=new T.Mesh(geometry,materials.roofHip);
          hip.position.set(x,eave,z);
          roofs.add(hip);
        }else{
          const fallback=new T.Group();
          for(const side of [-1,1]){
            const panel=box(side*width/4,rise/2,0,slope,.10,depth,'roof',fallback);
            panel.rotation.z=-side*pitch;
            const gable=new T.Mesh(gableGeometry,materials.wall);
            gable.position.set(0,0,side*(depth-OV)/2-.05);
            gable.scale.set(width-OV,rise,.10);
            gable.receiveShadow=true;
            fallback.add(gable);
          }
          box(0,rise+.024,0,.15,.10,depth+.045,'roofShade',fallback);
          placeModel('roof',fallback,x,eave,z,width,rise+.09,depth,0,roofs,'stretch',next.roofColor||null);
          if(next.dormers){
            // Little gabled windows poking out of both slopes.
            const spots=depth>2.8?[-depth*.22,depth*.22]:[0];
            for(const side of [-1,1])for(const dz of spots){
              const cx=side*width*.27,outer=cx+side*.27,surface=rise*(1-Math.abs(outer)/(width/2));
              const dormer=new T.Group();
              dormer.position.set(0,eave,z+dz);
              box(cx+side*.05,surface+.2,0,.56,.56,.62,'wall',dormer);
              const face=cx+side*.33;
              box(face+side*.004,surface+.22,0,.03,.38,.44,'base',dormer);
              const pane=box(face+side*.02,surface+.22,0,.03,.3,.36,'window',dormer);
              pane.renderOrder=2;
              const cap=new T.Group();
              cap.position.set(cx+side*.05,surface+.48,0);
              cap.rotation.y=side*Math.PI/2;
              smallGable(cap,.86,.62,.55,.12);
              dormer.add(cap);
              roofs.add(dormer);
            }
          }
        }
      }
      if(next.roof){
        // Fascia boards along the eaves and a ridge cap, so the roof reads as a finished edge.
        const fy=eave-.03;
        if(next.roofStyle==='hip'){
          for(const side of [-1,1]){box(x,fy,z+side*depth/2,width+.04,.12,.06,'base',roofs);box(x+side*width/2,fy,z,.06,.12,depth+.04,'base',roofs);}
        }else{
          for(const side of [-1,1])box(x+side*width/2*.995,fy,z,.07,.14,depth+.05,'base',roofs);
        }
      }
      if(next.roof&&next.chimney){
        const cx=width*.2,top=next.roofStyle==='hip'?Math.min(width,depth)/2*Math.tan(pitch):rise;
        const surface=top*(1-Math.abs(cx)/(width/2));
        const fb=box(0,.5,0,.4,1,.4,'roofShade',roofs);
        placeModel('chimney',fb,x+cx,eave+surface-.3,z-depth*.16,.46,1.25,.46,0,roofs,'stretch');
      }
      if(next.porch){
        // A covered porch at the front door: deck, step, two posts, a little gable roof, lantern and planters.
        const doorEdge=Object.entries(next.edges).find(([key,kind])=>kind==='door'&&key.startsWith('h,')&&+key.split(',')[2]===back);
        const px=doorEdge?(+doorEdge[0].split(',')[1]+.5)*cell-half:x;
        const pw=cell*4,pd=cell*2;
        const pz=back*cell-half;
        const deck=new T.Group();
        deck.position.set(px,0,pz);
        box(0,.07,pd/2,pw,.12,pd,'planks',deck);
        box(0,.03,pd+.14,pw*.55,.08,.3,'stone',deck);
        for(const side of [-1,1]){
          box(side*(pw/2-.08),1.0,pd-.1,.1,2,.1,'base',deck);
        }
        // lantern on the right post, planters either side of the step
        const lamp=new T.Mesh(new T.SphereGeometry(.09,10,8),materials.lamp);
        lamp.position.set(pw/2-.22,1.75,pd-.1);
        deck.add(lamp);
        for(const side of [-1,1]){
          box(side*(pw*.38),.2,pd-.25,.34,.28,.28,'planter',deck);
          box(side*(pw*.38),.38,pd-.25,.3,.1,.24,'green',deck);
          for(const k of [-1,0,1]){const b=box(side*(pw*.38)+k*.08,.47,pd-.25+(k%2)*.04,.09,.09,.09,'bloom',deck);b.castShadow=false;}
        }
        structures.add(deck);
        for(const side of [-1,1])solid(px+side*(pw/2-.08),pz+pd-.1,.14,.14);
        const cover=new T.Group();
        cover.position.set(px,1.98,pz+pd/2-.06);
        const r=smallGable(cover,pw+.2,pd+.12,.5,.2);
        cover.userData.rise=r;
        roofs.add(cover);
      }
      if(next.lights){
        // Warm string lights swagged along the front of the house.
        const zf=back*cell-half+.16,xl=left*cell-half-.1,xr=right*cell-half+.1;
        const swags=Math.max(2,Math.round((xr-xl)/1.1)),steps=8;
        const pts=[],spots=[];
        for(let n=0;n<swags;n++){
          let prev=null;
          for(let k=0;k<=steps;k++){
            const t=k/steps,px=xl+(n+t)*(xr-xl)/swags,py=2.0-.17*Math.sin(Math.PI*t);
            if(prev)pts.push(prev[0],prev[1],zf,px,py,zf);
            prev=[px,py];
            if(k%2===1)spots.push([px,py-.04]);
          }
        }
        const lineGeo=new T.BufferGeometry();
        lineGeo.setAttribute('position',new T.Float32BufferAttribute(pts,3));
        lightGeoms.push(lineGeo);
        structures.add(new T.LineSegments(lineGeo,materials.wire));
        const bulbs=new T.InstancedMesh(bulb,materials.lamp,spots.length);
        const m4=new T.Matrix4();
        spots.forEach(([px,py],i)=>{m4.makeTranslation(px,py,zf);bulbs.setMatrixAt(i,m4);});
        structures.add(bulbs);
      }
    }
  }

  // Progress (0..1) along a staircase at this world spot, or null when not on one.
  function rampProgress(x,z){
    for(const r of ramps){
      const lx=x-buildLot.x-r.x,lz=z-buildLot.z-r.z;
      const along=lx*r.dx+lz*r.dz+cell/2,across=-lx*r.dz+lz*r.dx;
      if(Math.abs(across)<cell/2+.02&&along>=0&&along<=STAIR_RUN*cell)return along/(STAIR_RUN*cell);
    }
    return null;
  }
  // Is this spot under the house's footprint (or upstairs)? Used for the roof cutaway.
  function hasInside(x,z,level){
    if(!layout||level)return !!layout&&level===1;
    const i=Math.floor((x-buildLot.x+half)/cell),j=Math.floor((z-buildLot.z+half)/cell);
    const t=layout.tiles[i+','+j];
    return !!t&&t!=='path';
  }
  // The floor height under the player and which level they are on. Staircases blend the two.
  function floorHeight(x,z,level=0){
    if(!layout||!hasUp)return {y:buildLot.y,level:0};
    const p=rampProgress(x,z);
    if(p===null)return {y:buildLot.y+(level?STORY:0),level};
    return {y:buildLot.y+p*STORY,level:p>=.93?1:p<=.04?0:level};
  }
  function blocked(x,z,level=0){
    if(!layout)return false;
    const lx=x-buildLot.x,lz=z-buildLot.z;
    if(level===1&&hasUp){
      const ci=Math.floor((lx+half)/cell),cj=Math.floor((lz+half)/cell);
      if(!layout.up.tiles[ci+','+cj]&&rampProgress(x,z)===null)return true;
    }
    return blockers.some(([bx,bz,w,d,lv])=>(lv===2||lv===level)&&Math.abs(lx-bx)<w&&Math.abs(lz-bz)<d);
  }

  set(initialLayout);
  const api={
    set,blocked,
    // Open or close one door of the home. Returns true when it is now shut.
    toggleDoor(dk){
      if(!layout)return null;
      const doors={...(layout.doorsClosed||{})};
      if(doors[dk])delete doors[dk];else doors[dk]=true;
      const nextLayout={...layout,doorsClosed:doors};
      saveBuildLot(nextLayout);set(nextLayout);
      return !!doors[dk];
    },
    moveTo(x,z){group.position.set(x,buildLot.y+.025,z);},
    get active(){return !!layout;},
    // o: {level, editing, cutaway, floor}. Roof and upper story hide while you are inside the house.
    show(inWorld,x,z,o={}){
      group.visible=inWorld&&!!layout;
      const camX=o.camX??x,camZ=o.camZ??z;
      if(o.editing){
        roofs.visible=!o.cutaway;
        upper.visible=o.floor===2||!o.cutaway;
        api.walls(o.cutaway?'cut':'up',camX,camZ);
        return;
      }
      const inside=hasInside(x,z,o.level|0);
      const m=o.walls||'auto';
      const eff=m==='auto'?(inside?'cut':'up'):m;
      roofs.visible=eff==='up'?!inside:false;
      upper.visible=!(inside&&!o.level);
      api.walls(eff,camX,camZ);
    },
    // mode: 'up' (full walls), 'cut' (walls facing the camera drop low), 'down' (all walls low).
    // Call every frame with the camera position (world). Walls ease toward their target height.
    walls(mode,camX,camZ){
      wallMode=mode;
      for(const w of wallPieces){
        let target=1;
        if(w.low){
          if(mode==='down')target=.2;
          else if(mode==='cut'){
            const dx=camX-(buildLot.x+w.x),dz=camZ-(buildLot.z+w.z);
            if(dx*w.nx+dz*w.nz>0)target=.2;
          }
        }
        const k=w.g.scale.y,n=Math.abs(k-target)<.01?target:k+(target-k)*.25;
        if(n!==k)w.g.scale.y=n;
      }
    },
    // True when a world point sits on or right beside something you built (floor, wall, item), so grass stays off it.
    covered(wx,wz){
      if(!layout)return false;
      const lx=wx-buildLot.x,lz=wz-buildLot.z;
      if(Math.abs(lx)>half+cell||Math.abs(lz)>half+cell)return false;
      const i=Math.floor((lx+half)/cell),j=Math.floor((lz+half)/cell);
      for(let di=-1;di<=1;di++)for(let dj=-1;dj<=1;dj++){
        const key=(i+di)+','+(j+dj);
        if(layout.tiles?.[key]||layout.items?.[key]||layout.up?.tiles?.[key])return true;
      }
      return false;
    },
    floorHeight,
    get hasUpper(){return hasUp;},
    dispose(){
      structures.clear();
      assets.dispose();
      prototypes.clear();
      group.removeFromParent();
      cube.dispose();
      gableGeometry.dispose();
      for(const g of [cyl,cone,ball,bulb,rim,arcGeo,...lightGeoms])g.dispose();
      Object.values(materials).forEach(material=>material.dispose());
    }
  };
  return api;
}
