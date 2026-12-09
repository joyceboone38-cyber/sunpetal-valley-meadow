import "./reef-save.js";
import * as T from './vendor/three.module.min.js';

import {editableVillageHome,seabedFrame,villageHomeIndex} from './reef-seabed-layout.js';
import {cottagePalette} from './reef-build-palette.js';
import {createStaticReefAssets} from './reef-model-loader.js';
import {furnitureById,furnitureRadius,buildFurniturePiece} from './reef-furniture.js';

const buildModels={
  wall:{file:'kenney/timber-wall',roughness:.91},
  door:{file:'kenney/timber-doorway',roughness:.91},
  window:{file:'kenney/timber-window',roughness:.91},
  roof:{file:'kenney/clay-gable',roughness:.93},
  planks:{file:'wood-planks',tint:'#efe1cc',roughness:.90},
  stone:{file:'mossy-border',tint:'#d4ddc5',roughness:.96},
  shelf:{file:'potion-shelf',tint:'#efe0ce',roughness:.86}
};

export const buildLot={
  x:seabedFrame.x+editableVillageHome.building.x,
  z:seabedFrame.z+editableVillageHome.building.z,
  size:16,cell:.75,toward:1,original:editableVillageHome.collisionId,
  id:editableVillageHome.building.id,propertyId:editableVillageHome.building.id
};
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
const {size,cell}=buildLot;
// The avatar is small, so house furniture is drawn a little smaller than its catalog size.
const FURNITURE_SCALE=.7;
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

export function makeBuildLot(scene,{initialLayout=loadBuildLot(),onModelReady}={}){
  const group=new T.Group();
  group.name='Player-built home';
  group.position.set(buildLot.x,.025,buildLot.z);
  scene.add(group);
  const materials=Object.fromEntries(Object.entries(cottagePalette)
    .map(([key,color])=>[key,new T.MeshStandardMaterial({color,roughness:.91})]));
  materials.lamp=new T.MeshBasicMaterial({color:0xffd98a});
  materials.bloom=new T.MeshStandardMaterial({color:0xff8fb8,roughness:.8});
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
  function placeModel(kind,fallback,x,y,z,width,height,depth,rotation=0,parent=structures,fit='stretch',tint=null){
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
      if(fit==='contain'){const k=Math.min(width/dimensions.x,height/dimensions.y,depth/dimensions.z);instance.scale.setScalar(k);}
      else if(fit==='span')instance.scale.setScalar(width/dimensions.x);
      else instance.scale.set(width/dimensions.x,height/dimensions.y,depth/dimensions.z);
      position.remove(fallback);
      position.add(instance);
      onModelReady?.();
    }).catch(()=>{ /* Keep the placement preview if the model is unavailable. */ });
  }

  function set(next){
    layout=next;
    materials.wall.color.set(next?.wallColor||cottagePalette.wall);
    materials.roof.color.set(next?.roofColor||cottagePalette.roof);
    materials.roofShade.color.set(next?.roofColor?new T.Color(next.roofColor).multiplyScalar(.78):cottagePalette.roofShade);
    materials.base.color.set(next?.trimColor||cottagePalette.base);
    structures.clear();
    homeKitchen.stoves.length=0;homeKitchen.fridges.length=0;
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
      const rotation=horizontal?0:Math.PI/2;
      const section=new T.Group();
      const segment=(along,y,len,height,material,depth=.11)=>box(along,y,0,len,height,depth,material,section);
      if(kind==='stone'){
        const fallback=box(0,.14,0,cell,.28,.15,'green',section);
        placeModel(kind,fallback,x,0,z,cell,.28,.15,rotation,structures,'span');
        solid(x,z,horizontal?cell:.15,horizontal?.15:cell);
      }else if(kind==='fence'){
        for(const offset of [-cell*.39,0,cell*.39])segment(offset,.34,.082,.68,'fence');
        segment(0,.23,cell,.07,'trim');
        segment(0,.46,cell,.07,'trim');
        section.position.set(x,0,z);
        section.rotation.y=rotation;
        structures.add(section);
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
            solid(x+(horizontal?offset:0),z+(horizontal?0:offset),horizontal?jambWidth:trimDepth,horizontal?trimDepth:jambWidth);
          }
          segment(0,1.99,cell,.23,'wall',depth);
          segment(0,1.90,cell,.075,'base',trimDepth);
          segment(0,2.08,width,.08,'base',trimDepth+.02);
          // An open door leaf swung back against the jamb, so a doorway reads as a door.
          const leaf=new T.Group();
          const panel=box(0,0,0,cell*.78,1.86,.045,'planks',leaf);
          panel.position.set(cell*.39,.93,0);
          box(cell*.62,.95,.03,.05,.05,.04,'trim',leaf);
          leaf.position.set(-cell*.43,0,.07);
          leaf.rotation.y=-1.25;
          section.add(leaf);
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
          finish();
        }else{
          segment(0,1.05,width,2.1,'wall',depth);
          finish();
        }
        if(kind!=='door')solid(x,z,horizontal?cell:trimDepth,horizontal?trimDepth:cell);
        section.position.set(x,0,z);
        section.rotation.y=rotation;
        structures.add(section);
      }
    }
    for(const [key,item] of Object.entries(next.items)){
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
          structures.add(holder);
          if(/stove/i.test(piece.id))homeKitchen.stoves.push({x:buildLot.x+x,z:buildLot.z+z});
          else if(/fridge/i.test(piece.id))homeKitchen.fridges.push({x:buildLot.x+x,z:buildLot.z+z});
          const half=Math.min(furnitureRadius(piece),1.1)*.85*FURNITURE_SCALE;
          if(!/^(rug|floor)/i.test(piece.id)&&!piece.parts.some(p=>/rug|floor/i.test(p.file)))solid(x,z,half,half);
        }
        continue;
      }
      if(item.kind==='shelf'){
        const fallback=box(0,.38,0,.66,.76,.25,'table');
        placeModel(item.kind,fallback,x,.054,z,.66,.78,.25,item.rotation*Math.PI/2,structures,'contain');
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
    if(occupied.length){
      const xs=occupied.map(([x])=>x),zs=occupied.map(([,z])=>z);
      const left=Math.min(...xs),right=Math.max(...xs)+1;
      const front=Math.min(...zs),back=Math.max(...zs)+1;
      const x=(left+right)*cell/2-half,z=(front+back)*cell/2-half;
      const width=(right-left)*cell+.34,depth=(back-front)*cell+.34;
      const eave=2.08;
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
          const hip=new T.Mesh(geometry,materials.roof);
          hip.material.side=T.DoubleSide;
          hip.position.set(x,eave,z);
          roofs.add(hip);
        }else{
          const fallback=new T.Group();
          for(const side of [-1,1]){
            const panel=box(side*width/4,rise/2,0,slope,.10,depth,'roof',fallback);
            panel.rotation.z=-side*pitch;
            const gable=new T.Mesh(gableGeometry,materials.wall);
            gable.position.set(0,0,side*(depth-.34)/2-.05);
            gable.scale.set(width-.34,rise,.10);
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
    }
  }

  function blocked(x,z){
    if(!layout)return false;
    return blockers.some(([bx,bz,w,d])=>Math.abs(x-buildLot.x-bx)<w&&Math.abs(z-buildLot.z-bz)<d);
  }

  set(initialLayout);
  return {
    set,blocked,
    moveTo(x,z){group.position.set(x,.025,z);},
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
