import * as T from './vendor/three.module.min.js';

import {cottagePalette} from './reef-build-palette.js';
import {createStaticReefAssets} from './reef-model-loader.js';

const buildModels={
  planks:{file:'wood-planks',tint:'#efe1cc',roughness:.90},
  stone:{file:'mossy-border',tint:'#d4ddc5',roughness:.96},
  shelf:{file:'potion-shelf',tint:'#efe0ce',roughness:.86}
};

export const buildLot={x:-97,z:5,size:8,cell:.75,original:'forest-home-2'};
const storageKey='sunpetal-build-lot-v1';
const {size,cell}=buildLot;
const half=size*cell/2;
export const emptyLot=()=>({tiles:{},edges:{},items:{},roof:false});

export function loadBuildLot(){
  try{
    const saved=JSON.parse(localStorage.getItem(storageKey));
    if(saved?.version===1&&saved.layout?.tiles&&saved.layout?.edges&&saved.layout?.items)return saved.layout;
  }catch{}
  return null;
}

export function saveBuildLot(layout){
  localStorage.setItem(storageKey,JSON.stringify({version:1,layout}));
}

export function makeBuildLot(scene,{initialLayout=loadBuildLot(),onModelReady}={}){
  const group=new T.Group();
  group.name='Player-built home';
  group.position.set(buildLot.x,.025,buildLot.z);
  scene.add(group);
  const materials=Object.fromEntries(Object.entries(cottagePalette)
    .map(([key,color])=>[key,new T.MeshStandardMaterial({color,roughness:.91})]));
  const cube=new T.BoxGeometry();
  const gableProfile=new T.Shape();
  gableProfile.moveTo(-.5,0);
  gableProfile.lineTo(0,1);
  gableProfile.lineTo(.5,0);
  gableProfile.closePath();
  const gableGeometry=new T.ExtrudeGeometry(gableProfile,{depth:1,bevelEnabled:false});
  const roofs=new T.Group();
  const structures=new T.Group();
  group.add(structures,roofs);
  const assets=createStaticReefAssets();
  const prototypes=new Map();
  let blockers=[];
  let layout=null;

  function box(x,y,z,w,h,d,material,parent=structures){
    const mesh=new T.Mesh(cube,materials[material]);
    mesh.position.set(x,y,z);
    mesh.scale.set(w,h,d);
    mesh.receiveShadow=true;
    parent.add(mesh);
    return mesh;
  }

  function solid(x,z,w,d){
    blockers.push([x,z,w/2+.13,d/2+.13]);
  }

  function loadBuildModel(kind){
    if(!prototypes.has(kind)){
      const {file,tint,roughness}=buildModels[kind];
      const color=new T.Color(tint);
      const load=assets.load('./environment/build/'+file+'.glb').then(({scene:model})=>{
        const styled=new Set();
        model.traverse(object=>{
          if(!object.isMesh)return;
          object.receiveShadow=true;
          for(const material of Array.isArray(object.material)?object.material:[object.material]){
            if(styled.has(material))continue;
            styled.add(material);
            material.color?.multiply(color);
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

  function placeModel(kind,fallback,x,y,z,width,height,depth,rotation=0){
    const position=new T.Group();
    position.position.set(x,y,z);
    position.rotation.y=rotation;
    position.add(fallback);
    structures.add(position);
    loadBuildModel(kind).then(({model,dimensions})=>{
      if(!position.parent)return;
      const instance=model.clone();
      instance.scale.set(width/dimensions.x,height/dimensions.y,depth/dimensions.z);
      position.remove(fallback);
      position.add(instance);
      onModelReady?.();
    }).catch(()=>{ /* Keep the placement preview if the model is unavailable. */ });
  }

  function set(next){
    layout=next;
    structures.clear();
    roofs.clear();
    blockers=[];
    group.visible=!!next;
    if(!next)return;
    const occupied=[];
    for(const [key,kind] of Object.entries(next.tiles)){
      const [x,z]=key.split(',').map(Number);
      if(kind!=='path')occupied.push([x,z]);
      if(kind==='planks'){
        const fallback=box(0,.025,0,cell,.05,cell,'floor');
        placeModel(kind,fallback,(x+.5)*cell-half,0,(z+.5)*cell-half,cell,.053,cell);
        continue;
      }
      box(x*cell-half+cell/2,kind==='path'?.004:.02,z*cell-half+cell/2,cell,
        kind==='path'?.025:.065,cell,kind==='path'?'path':'floor');
    }
    for(const [key,kind] of Object.entries(next.edges)){
      const [axis,gridX,gridZ]=key.split(',');
      const horizontal=axis==='h';
      const x=(+gridX+(horizontal?.5:0))*cell-half;
      const z=(+gridZ+(horizontal?0:.5))*cell-half;
      const segment=(along,y,len,height,material,depth=.11)=>{
        const alongX=horizontal?along:0,alongZ=horizontal?0:along;
        box(x+alongX,y,z+alongZ,horizontal?len:depth,height,horizontal?depth:len,material);
      };
      if(kind!=='fence'&&kind!=='stone')segment(0,2.05,cell+.045,.10,'trim',.14);
      if(kind==='door'){
        for(const side of [-1,1]){
          segment(side*cell*.46,1.05,cell*.085,2.1,'trim',.15);
          solid(x+(horizontal?side*cell*.46:0),z+(horizontal?0:side*cell*.46),horizontal?cell*.085:.11,horizontal?.11:cell*.085);
        }
        segment(0,1.99,cell,.23,'wall');
        segment(0,1.90,cell,.075,'trim',.15);
      }else if(kind==='window'){
        segment(0,.39,cell,.78,'wall');
        segment(0,1.80,cell,.58,'wall');
        segment(0,1.15,cell*.88,.74,'window');
        segment(0,1.15,.055,.79,'trim',.14);
        segment(0,1.15,cell*.91,.045,'trim',.14);
        segment(0,.76,cell,.075,'trim',.20);
        segment(0,1.55,cell,.070,'trim',.15);
        for(const side of [-1,1])segment(side*cell*.45,1.15,.060,.81,'trim',.15);
        solid(x,z,horizontal?cell:.11,horizontal?.11:cell);
      }else if(kind==='stone'){
        const fallback=box(0,.14,0,cell,.28,.15,'green');
        placeModel(kind,fallback,x,0,z,cell,.28,.15,horizontal?0:Math.PI/2);
        solid(x,z,horizontal?cell:.15,horizontal?.15:cell);
      }else if(kind==='fence'){
        for(const offset of [-cell*.39,0,cell*.39])segment(offset,.34,.082,.68,'fence');
        segment(0,.23,cell,.07,'trim');
        segment(0,.46,cell,.07,'trim');
        solid(x,z,horizontal?cell:.11,horizontal?.11:cell);
      }else{
        segment(0,1.05,cell+.045,2.1,'wall');
        segment(0,.09,cell+.045,.18,'trim',.14);
        segment(-cell/2,1.08,.05,1.9,'trim',.13);
        solid(x,z,horizontal?cell:.11,horizontal?.11:cell);
      }
    }
    for(const [key,item] of Object.entries(next.items)){
      const [i,j]=key.split(',').map(Number);
      const x=(i+.5)*cell-half,z=(j+.5)*cell-half;
      const rotated=item.rotation%2===1;
      if(item.kind==='shelf'){
        const fallback=box(0,.38,0,.66,.76,.25,'table');
        placeModel(item.kind,fallback,x,.054,z,.66,.78,.25,item.rotation*Math.PI/2);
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
    if(next.roof&&occupied.length){
      const xs=occupied.map(([x])=>x),zs=occupied.map(([,z])=>z);
      const left=Math.min(...xs),right=Math.max(...xs)+1;
      const front=Math.min(...zs),back=Math.max(...zs)+1;
      const x=(left+right)*cell/2-half,z=(front+back)*cell/2-half;
      const width=(right-left)*cell+.34,depth=(back-front)*cell+.34;
      const eave=2.08;
      const pitch=.43;
      const ridge=eave+width/2*Math.tan(pitch);
      const slope=width/2/Math.cos(pitch);
      for(const side of [-1,1]){
        const panel=box(x+side*width/4,(eave+ridge)/2,z,slope,.10,depth,'roof',roofs);
        panel.rotation.z=-side*pitch;
        const courses=Math.max(3,Math.round(slope/.38));
        for(let row=0;row<courses;row++){
          const fraction=(row+.5)/courses;
          const course=box(x+side*width/2*fraction,ridge-(ridge-eave)*fraction+.052,z,
            slope/courses+.018,.033,depth-.075,row%2===0?'roofLight':'roof',roofs);
          course.rotation.z=panel.rotation.z;
        }
        for(const edge of [-1,1]){
          const fascia=box(panel.position.x,panel.position.y,z+edge*depth/2,slope,.12,.065,'roofShade',roofs);
          fascia.rotation.z=panel.rotation.z;
        }
        const gable=new T.Mesh(gableGeometry,materials.wall);
        gable.position.set(x,eave,z+side*(depth-.34)/2-.05);
        gable.scale.set(width-.34,ridge-eave,.10);
        gable.receiveShadow=true;
        roofs.add(gable);
      }
      box(x,ridge+.024,z,.15,.10,depth+.045,'roofShade',roofs);
    }
  }

  function blocked(x,z){
    if(!layout)return false;
    return blockers.some(([bx,bz,w,d])=>Math.abs(x-buildLot.x-bx)<w&&Math.abs(z-buildLot.z-bz)<d);
  }

  set(initialLayout);
  return {
    set,blocked,
    get active(){return !!layout;},
    show(inWorld,x,z){
      group.visible=inWorld&&!!layout;
      roofs.visible=Math.abs(x-buildLot.x)>half||Math.abs(z-buildLot.z)>half;
    },
    dispose(){
      structures.clear();
      assets.dispose();
      prototypes.clear();
      group.removeFromParent();
      cube.dispose();
      gableGeometry.dispose();
      Object.values(materials).forEach(material=>material.dispose());
    }
  };
}
