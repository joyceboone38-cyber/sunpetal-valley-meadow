import * as T from './vendor/three.module.min.js';
import { buildCobblePath } from './reef-cobble-path.js';
import { buildGardenBorders } from './reef-garden-border.js';
import { homeStore } from './reef-homes.js';
import { riverCenter, riverHalfWidth, villageBuildings, villageLane } from './reef-seabed-layout.js';

export async function buildForestSettlement(group,stream,groundHeight=()=>0){
  const town={group};
  const yards=villageBuildings.map(b=>[b.x,b.z]);
  const planters=town.group.getObjectByName('Cottage kitchen gardens and plaza planters');
  planters.children.slice(0,yards.length*10).forEach(obj=>obj.removeFromParent());
  const decor=town.group.getObjectByName('Small settlement decorations');
  villageBuildings.forEach((b,i)=>{
    // Flowerpots sit beside the door: the south row faces north, so its pots move to the other side.
    if(Math.abs(b.yaw)>1)for(const prop of decor.children.slice(i*4,i*4+4))prop.position.z-=5.3;
  });
  for(const name of ['Farmhouse.glb','teal-roof-cottage','violet-tower'])town.group.getObjectByName(name)?.removeFromParent();
  const modelAt=(name,x,z,yaw=0)=>{
    const source=town.group.getObjectByName(name);
    if(!source)return new T.Group();
    const model=source.clone(true);
    model.position.set(x,0,z);
    model.rotation.y=yaw;
    town.group.add(model);
    return model;
  };
  // A compact market fronts the bridge. The pavilion and pond form a quiet garden behind it.
  const fountain=town.group.getObjectByName('Shell Fountain');
  fountain.position.set(-16,0,5);
  for(const [name,oldX,x,z,yaw] of [
    ['Rosewood_Boutique.glb',-26,-25,-1,.45],
    ['Mosslight_Tavern.glb',21,-5,-1,-.7],
    ['Market_Stall.glb',-7,-52,9,3.1],
    ['Market_Stall.glb',6,-14,14,3.4]
  ]){
    const item=town.group.children.find(o=>o.name===name&&o.position.x===oldX);
    if(item){item.position.set(x,0,z);item.rotation.y=yaw;}
  }
  // Keep the shared green open and concentrate the tree canopy toward the outer edges.
  modelAt('bench',-70,8,0);
  modelAt('bench',-60,8,0);
  modelAt('bench',-9,11,Math.PI);
  for(const [x,z] of [[-81,24],[-78,26],[-74,27],[-71,24],[-67,25],[-84,17],[-83,13],[-85,8],[-85,2],[-84,-5],[-82,-13],[-76,-16],[-72,-17],[-62,-16],[-56,-12],[-52,-6],[-35,-7],[-30,-10],[-26,-14],[-21,-16],[-13,-17],[-5,-14],[-3,-8],[-2,0],[-4,10],[-7,16],[-12,18],[-19,18],[-26,15],[-32,12]]){
    const tree=modelAt(x<-74?'round_tree':'pine_tree',x,z,x*.5);
    tree.scale.setScalar(.74+.24*Math.abs(Math.sin(x+z)));
  }
  for(const [x,z] of [[-81,11],[-74,12],[-63,10],[-60,13],[-74,0],[-73,-8],[-60,-3],[-59,-9],[-52,9],[-48,12],[-40,-2],[-32,5],[-27,9],[-20,-6],[-15,-6],[-9,-6],[-4,5],[-10,15],[-24,14]]){
    modelAt('apple_bush',x,z,x);
  }
  const mat=(color)=>new T.MeshStandardMaterial({color,roughness:.94});
  const box=new T.BoxGeometry(1,1,1);
  const sprout=new T.IcosahedronGeometry(1,0);
  const put=(geo,material,x,y,z,sx,sy,sz)=>{
    const mesh=new T.Mesh(geo,material);
    mesh.position.set(x,y,z);
    mesh.scale.set(sx,sy,sz);
    town.group.add(mesh);
  };
  const ivory=mat('#d4c8a8'),rose=mat('#e6a7ab'),gold=mat('#ebc175');
  for(const [x,z] of [[-63,4],[-72,8],[-54,5],[-51,-2],[-47,12],[-41,12],[-40,-1],[-48,-2],[-24,5],[-16,8],[-16,1],[-21,-4],[-12,-5],[-13,-12]]){
    for(let i=0;i<9;i++){
      const a=i*2.4,r=.3+i*.13;
      put(sprout,[ivory,rose,gold][i%3],x+Math.cos(a)*r,.18,z+Math.sin(a)*r,.13,.18,.13);
    }
  }
  const route=[...villageLane,...villageBuildings.flatMap(b=>[[b.x,b.z+Math.sign(Math.cos(b.yaw))*3],[b.x,b.z+Math.sign(Math.cos(b.yaw))*5.5]])];
  const inVillage=(x,z,pad=0)=>x>-123-pad&&x<-49+pad&&z>-10-pad&&z<23+pad;
  const water=town.group.getObjectByName('Bridge lagoon water');
  const center=riverCenter;
  const half=riverHalfWidth;
  const offset=(x,z)=>Math.abs(x-center(z));
  const terrain=town.group.getObjectByName('Seabed').geometry;
  const ground=terrain.attributes.position;
  const grassColors=terrain.attributes.color;
  const bankColor=new T.Color('#a4946d');
  const forestColor=new T.Color('#7db65a');
  const groundColor=new T.Color();
  for(let i=0;i<ground.count;i++){
    const x=ground.getX(i),z=ground.getZ(i);
    const distance=offset(x,z)-half(z);
    const slope=T.MathUtils.smoothstep(distance,-1.6,2.4);
    const bridgeApproach=T.MathUtils.smoothstep(Math.abs(z-5.5),1.1,3);
    const y=distance<2.4?T.MathUtils.lerp(-2.4,-.02,slope):ground.getY(i);
    ground.setY(i,T.MathUtils.lerp(-.02,y, distance<.15?1:bridgeApproach));
    groundColor.fromBufferAttribute(grassColors,i);
    if(x<-53)groundColor.lerp(forestColor,.5);
    groundColor.lerp(bankColor,(1-T.MathUtils.smoothstep(distance,.35,2.8))*.9);
    grassColors.setXYZ(i,groundColor.r,groundColor.g,groundColor.b);
  }
  ground.needsUpdate=true;
  grassColors.needsUpdate=true;
  terrain.computeVertexNormals();
  const coordinates=[],uv=[],indices=[],shades=[];
  const deep=new T.Color('#206f92'),shallows=new T.Color('#84cec0');
  for(let row=0;row<=202;row++){
    const z=-55+row*.62;
    for(let across=0;across<=12;across++){
      const t=across/12;
      coordinates.push(center(z)+(2*t-1)*(half(z)+.9),-1.02,z);
      uv.push(t,row/23);
      deep.clone().lerp(shallows,T.MathUtils.smoothstep(Math.abs(t-.5)*2,.16,.97)).toArray(shades,shades.length);
      const i=row*13+across;
      if(row&&across)indices.push(i-14,i-1,i,i-14,i,i-13);
    }
  }
  const river=new T.BufferGeometry();
  river.setAttribute('position',new T.Float32BufferAttribute(coordinates,3));
  river.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  river.setAttribute('color',new T.Float32BufferAttribute(shades,3));
  river.setIndex(indices);
  river.computeVertexNormals();
  const textureCanvas=document.createElement('canvas');
  textureCanvas.width=textureCanvas.height=128;
  const paint=textureCanvas.getContext('2d');
  const pixels=paint.createImageData(128,128);
  for(let y=0;y<128;y++)for(let x=0;x<128;x++){
    const u=x*Math.PI/64,v=y*Math.PI/64;
    const a=Math.sin(u*3+.75*Math.sin(v*2));
    const b=Math.sin(v*3+.92*Math.sin(u*2+v));
    const line=Math.exp(-19*(a*b)**2);
    const tone=Math.round(188+67*line);
    pixels.data.set([tone,Math.min(255,tone+9),255,255],4*(y*128+x));
  }
  paint.putImageData(pixels,0,0);
  const waterTexture=new T.CanvasTexture(textureCanvas);
  waterTexture.colorSpace=T.SRGBColorSpace;
  waterTexture.wrapS=waterTexture.wrapT=T.RepeatWrapping;
  waterTexture.repeat.set(2,1);
  const material=water.material.clone();
  material.map=waterTexture;
  const riverMesh=new T.Mesh(river,material);
  riverMesh.name='Concept river';
  town.group.add(riverMesh);
  water.visible=false;

  // Understory and canopy surround the village, with small clearings around cottages and crops.
  const clearings=[[-52,9,3],...yards.map(([x,z])=>[x,z,4.7])];
  let seed=119;
  const random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
  const existingTrees=town.group.children.filter(o=>['pine_tree','round_tree'].includes(o.name)).map(o=>[o.position.x,o.position.z]);
  for(let i=0;i<540;i++){
    const x=-110+random()*61,z=-38+random()*80;
    if(offset(x,z)<half(z)+2.8||inVillage(x,z,1.5)||clearings.some(([cx,cz,r])=>Math.hypot(cx-x,cz-z)<r)||
       route.some(([cx,cz])=>Math.hypot(cx-x,cz-z)<2.7)||existingTrees.some(([cx,cz])=>Math.hypot(cx-x,cz-z)<3.25))continue;
    const tree=modelAt(random()<.68?'pine_tree':'round_tree',x,z,random()*6.28);
    tree.scale.setScalar(.64+random()*.35);
    existingTrees.push([x,z]);
  }
  for(const obj of town.group.children){
    if(obj===riverMesh||obj===water||obj.isInstancedMesh||obj.name==='Seabed')continue;
    if(['round_tree','pine_tree','apple_bush','bush','small_rocks'].includes(obj.name)&&offset(obj.position.x,obj.position.z)<half(obj.position.z)+1.45)obj.visible=false;
  }
  for(const obj of town.group.children){
    if([ivory,rose,gold].includes(obj.material)&&offset(obj.position.x,obj.position.z)<half(obj.position.z)+1.4)obj.visible=false;
  }
  const tufts=town.group.getObjectByName('Meadow grass tufts');
  const matrix=new T.Matrix4(),point=new T.Vector3();
  for(let i=0;i<tufts.count;i++){
    tufts.getMatrixAt(i,matrix);
    point.setFromMatrixPosition(matrix);
    if(offset(point.x,point.z)<half(point.z)+1.15)tufts.setMatrixAt(i,new T.Matrix4().makeScale(0,0,0));
  }
  tufts.instanceMatrix.needsUpdate=true;
  for(const [x,z] of [[-21,-9],[-12,-8],[-9,-13],[-17,-15]]){
    modelAt('round_tree',x,z);
  }

  for (const obj of town.group.children) if(obj.name==='Pastel cloud'||obj.name==='cloud-jelly.glb') obj.visible=false;
  for(const prop of town.group.children){
    if(['pine_tree','round_tree'].includes(prop.name)&&
      prop.position.x>-55&&prop.position.x<-47&&prop.position.z>8&&prop.position.z<15){
      prop.visible=false;
    }
  }
  for(const prop of town.group.children){
    if(['pine_tree','round_tree','apple_bush','bush','small_rocks'].includes(prop.name)&&inVillage(prop.position.x,prop.position.z))prop.visible=false;
  }
  const vegetation=town.group.children.filter(o=>o.visible&&['round_tree','pine_tree','apple_bush','bush'].includes(o.name));
  const earthPatches=vegetation.map((obj,i)=>{
    const tree=obj.name.endsWith('_tree');
    return {
      x:obj.position.x,z:obj.position.z,phase:i*2.39,
      radius:(tree?1.65:1.05)*(.84+random()*.4),
      stretch:.74+random()*.31
    };
  });
  const soilBlend=new Float32Array(ground.count);
  const mulch=new T.Color('#92734f');
  const moss=new T.Color('#738855');
  for(let i=0;i<ground.count;i++){
    const x=ground.getX(i),z=ground.getZ(i);
    if(offset(x,z)<half(z)+.9)continue;
    let strength=0;
    for(const patch of earthPatches){
      const dx=x-patch.x,dz=z-patch.z;
      if(Math.abs(dx)>2.7||Math.abs(dz)>2.7)continue;
      const angle=Math.atan2(dz,dx);
      const edge=1+.19*Math.sin(3*angle+patch.phase)+.10*Math.cos(5*angle-patch.phase);
      const distance=Math.hypot(dx,dz/patch.stretch)/(patch.radius*edge);
      strength=Math.max(strength,1-T.MathUtils.smoothstep(distance,.22,1.33));
    }
    soilBlend[i]=strength;
    if(!strength)continue;
    groundColor.fromBufferAttribute(grassColors,i);
    groundColor.lerp(moss,strength*.24).lerp(mulch,strength*.59);
    grassColors.setXYZ(i,groundColor.r,groundColor.g,groundColor.b);
  }
  grassColors.needsUpdate=true;
  const leafGeo=new T.CircleGeometry(1,4);
  leafGeo.rotateX(-Math.PI/2);
  const leafLitter=new T.InstancedMesh(leafGeo,new T.MeshStandardMaterial({roughness:1,side:T.DoubleSide}),earthPatches.length*6);
  const litterColors=['#a68b5b','#99764f','#ac925e','#89905e'].map(c=>new T.Color(c));
  const fleck=new T.Object3D();
  let leafCount=0;
  for(const patch of earthPatches){
    for(let i=0;i<6;i++){
      const angle=random()*Math.PI*2,r=(.48+random()*.60)*patch.radius;
      const x=patch.x+Math.cos(angle)*r,z=patch.z+Math.sin(angle)*r*patch.stretch;
      if(offset(x,z)<half(z)+2.5)continue;
      fleck.position.set(x,.045,z);
      fleck.rotation.y=random()*Math.PI;
      fleck.scale.set(.06+random()*.06,1,.04+random()*.04);
      fleck.updateMatrix();
      leafLitter.setMatrixAt(leafCount,fleck.matrix);
      leafLitter.setColorAt(leafCount++,litterColors[Math.floor(random()*litterColors.length)]);
    }
  }
  leafLitter.count=leafCount;
  leafLitter.name='Forest floor leaf litter';
  town.group.add(leafLitter);
  const staged=[
    ['creek-bakery',-17,-6,4.1,.15]
  ];
  for(const [id,x,z,height,yaw] of staged){
    for(const prop of town.group.children) if(['pine_tree','round_tree','apple_bush','bush'].includes(prop.name)&&Math.hypot(prop.position.x-x,prop.position.z-z)<2.6)prop.visible=false;
    stream.add(id+'.glb',{x,z,height,yaw,name:id});
  }
  for(const prop of town.group.children){
    if(['pine_tree','round_tree','apple_bush','bush'].includes(prop.name)&&Math.hypot(prop.position.x+57,prop.position.z-9)<3.2)prop.visible=false;
  }
  const loader=new T.TextureLoader();
  const loadSurface=async(name)=>{
    const surface=await loader.loadAsync('./environment/'+name+'-preview.webp');
    surface.colorSpace=T.SRGBColorSpace;
    surface.wrapS=surface.wrapT=T.RepeatWrapping;
    surface.anisotropy=8;
    return surface;
  };
  const [forestSoil,stoneWall]=await Promise.all([loadSurface('mossy_terra_sphere'),loadSurface('stone_tile_wall')]);
  terrain.setAttribute('soilBlend',new T.BufferAttribute(soilBlend,1));
  const seabed=town.group.getObjectByName('Seabed');
  seabed.material.onBeforeCompile=shader=>{
    shader.uniforms.forestSoil={value:forestSoil};
    shader.vertexShader='attribute float soilBlend; varying float vSoilBlend; varying vec2 vGroundXZ;\n'+
      shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nvSoilBlend=soilBlend; vGroundXZ=position.xz;');
    shader.fragmentShader='uniform sampler2D forestSoil; varying float vSoilBlend; varying vec2 vGroundXZ;\n'+
      shader.fragmentShader.replace('#include <color_fragment>',
        '#include <color_fragment>\nvec3 sampleSoil=texture2D(forestSoil,vGroundXZ*.31).rgb;\ndiffuseColor.rgb=mix(diffuseColor.rgb,sampleSoil,vSoilBlend*.72);');
  };
  const masonry= new T.MeshStandardMaterial({map:stoneWall,color:'#c4b8a2',roughness:.94});
  const abutmentGeometry=new T.BoxGeometry(.85,1.05,2.85);
  for(const x of [-48.85,-39.15]){
    const abutment=new T.Mesh(abutmentGeometry,masonry);
    abutment.position.set(x,-.56,5.5);
    town.group.add(abutment);
  }
  for(const [x,z,height,yaw] of [[-69,2.4,3.6,.4],[-63,10.4,3.5,-.5],[-81,2.2,3.7,1.1],[-87,10.2,3.5,.2]]){
    stream.add('farm/Apple_Tree.glb',{x,z,height,yaw,name:'apple-tree',onReady(){
      for(const prop of town.group.children){
        if(['pine_tree','round_tree','apple_bush','bush'].includes(prop.name)&&Math.hypot(prop.position.x-x,prop.position.z-z)<2.5)prop.visible=false;
      }
    }});
  }
  for(const [file,x,z,height,yaw] of [
    ['Whimsical_Garden_Well',-57,2.2,2.0,.3],
    ['Red_Barn',-92,-13,4.6,0],
    ['Windmill',-106,-12,6,.4],
    ['Fantasy_Villa',-66,-14,5.2,0],
    ['Cozy_Stable_Haven',-96,25,3.2,Math.PI],
    ['Haystack_With_Pitchfork',-99,-12,1.7,.5],
    ['Hay_Bale',-86,-12,.9,.2],
    ['Hay_Bale',-85,-11,.9,-.4],
    ['Giant_Tree_Stump',-56,11.5,1.0,.8],
    ['Wheat_Sheaf_A',-84,-13.2,1.0,0],
    ['Wheat_Sheaf_A',-83,-12.4,.95,1]
  ])stream.add('farm/'+file+'.glb',{x,z,height,yaw,name:'farm-'+file,onReady(){for(const prop of town.group.children)if(['pine_tree','round_tree','apple_bush','bush','small_rocks'].includes(prop.name)&&Math.hypot(prop.position.x-x,prop.position.z-z)<(height>3?5:2))prop.visible=false;}});
  const farms=villageBuildings.map(b=>({home:[b.x,b.z],garden:[b.x+5.2,b.z]}));
  const plotSoil=mat('#76543b'),ridgeSoil=mat('#a37a50');
  const stakes=mat('#bf9a70');
  const cropMaterials=[mat('#74a558'),mat('#9aba65'),mat('#c78f51')];
  const gardens=new T.Group();
  gardens.name='Residential farm plots';
  town.group.add(gardens);
  town.group.updateMatrixWorld(true);
  const houseBoxes=farms.map(({home:[x,z]})=>{
    const home=town.group.children.find(o=>o.position.x===x&&o.position.z===z&&
      /Cottage\.glb$/.test(o.name));
    return home?new T.Box3().setFromObject(home):new T.Box3();
  });
  const claimed=[];
  const plotOffsets=Array.from({length:6},(_,i)=>[(i%3-1)*1.35,i<3?-.83:.83]);
  function usableGarden(x,z){
    if(claimed.some(([cx,cz])=>Math.abs(cx-x)<4.25&&Math.abs(cz-z)<3.55))return false;
    return plotOffsets.every(([dx,dz])=>{
      const px=x+dx,pz=z+dz;
      const wx=px+town.group.position.x,wz=pz+town.group.position.z;
      return offset(px,pz)>half(pz)+2.2&&route.every(([rx,rz])=>Math.hypot(rx-px,rz-pz)>1.35)&&
        houseBoxes.every(b=>wx<=b.min.x-.6||wx>=b.max.x+.6||wz<=b.min.z-.7||wz>=b.max.z+.7);
    });
  }
  function plotGround(x,z){
    const originX=ground.getX(0),originZ=ground.getZ(0);
    const rowWidth=terrain.parameters.widthSegments+1;
    const gx=(x-originX)/(ground.getX(1)-originX);
    const gz=(z-originZ)/(ground.getZ(rowWidth)-originZ);
    const ix=Math.floor(gx),iz=Math.floor(gz);
    const i=iz*rowWidth+ix,fx=gx-ix,fz=gz-iz;
    const front=T.MathUtils.lerp(ground.getY(i),ground.getY(i+1),fx);
    const back=T.MathUtils.lerp(ground.getY(i+rowWidth),ground.getY(i+rowWidth+1),fx);
    return T.MathUtils.lerp(front,back,fz);
  }
  for(let home=0;home<farms.length;home++){
    const [gx,gz]=farms[home].garden;
    const candidates=[[gx,gz]];
    for(const radius of [.8,1.6,2.4,3.2,4]){
      for(let i=0;i<12;i++)candidates.push([gx+Math.cos(i*Math.PI/6)*radius,gz+Math.sin(i*Math.PI/6)*radius]);
    }
    const site=candidates.find(([x,z])=>usableGarden(x,z));
    if(!site)throw Error('No clear garden at property '+(home+1));
    const [x,z]=site;
    claimed.push(site);
    for(const prop of town.group.children){
      if(['pine_tree','round_tree','apple_bush','bush','small_rocks','picket-fence-brown.glb'].includes(prop.name)&&
        Math.abs(prop.position.x-x)<2.8&&Math.abs(prop.position.z-z)<2.2)prop.visible=false;
    }
    const garden=new T.Group();
    garden.name='Property '+(home+1)+' farm';
    gardens.add(garden);
    const add=(geometry,material,x,y,z,sx,sy,sz)=>{
      const obj=new T.Mesh(geometry,material);
      obj.position.set(x,y+plotGround(x,z),z);
      obj.scale.set(sx,sy,sz);
      garden.add(obj);
    };
    for(let i=0;i<6;i++){
      const [dx,dz]=plotOffsets[i];
      const px=x+dx,pz=z+dz;
      if(i%3===2){
        for(const sx of [-1,1])for(const sz of [-1,1]){
          add(box,stakes,px+sx*.52,.13,pz+sz*.61,.075,.26,.075);
        }
        continue;
      }
      add(box,plotSoil,px,.075,pz,1.12,.20,1.31);
      for(const side of [-1,1]){
        add(box,ridgeSoil,px+side*.26,.19,pz,.20,.065,1.09);
        for(let plant=0;plant<3;plant++){
          add(sprout,cropMaterials[(home+i)%3],px+side*.26,.28,pz+(plant-1)*.34,.10,.14,.12);
        }
      }
    }
  }
  const laneAt=x=>{const i=Math.max(0,villageLane.findIndex(p=>p[0]<x)-1);const [a,b]=[villageLane[i],villageLane[Math.min(i+1,villageLane.length-1)]];return a[1]+(b[1]-a[1])*Math.max(0,Math.min(1,(x-a[0])/(b[0]-a[0]||1)));};
  const lane=villageLane.map(([x,z])=>[x,z]);
  const trailRoutes=[
    {width:2.7,points:lane},
    {width:1.8,points:[[-39,5.5],[-34,6.6],[-29,7.4],[-24,6.8],[-21,5.9]]},
    {width:1.18,points:[[-21,5.9],[-22,2],[-20,-2],[-17,-3.4]]},
    {width:1.15,points:[[-21,5.9],[-21,9],[-18,11],[-14,11],[-10,8],[-8,4]]},
    {width:1.05,points:[[-56,6],[-54,7.6],[-52.4,8.2]]},
  ];
  // Every cottage gets its own dirt path from the lane to the front door.
  for(const b of villageBuildings){
    const toward=Math.sign(Math.cos(b.yaw));
    const laneZ=laneAt(b.x);
    trailRoutes.push({width:1.35,points:[[b.x,laneZ-toward*.4],[b.x,b.z+toward*6.9]]});
  }
  // Flowerpots and planters never stand in the walkway: nudge any that do onto the border beside it.
  for(const prop of [...decor.children,...planters.children]){
    const {x,z}=prop.position;
    if(x>-110&&x<-48&&Math.abs(z-laneAt(x))<2.3){
      const side=z>=laneAt(x)?1:-1;
      prop.position.z=laneAt(x)+side*2.7;
    }
  }
  buildCobblePath(town.group,{
    heightAt:groundHeight,
    lane:villageLane.map(([x,z])=>[x,z]),
    doors:villageBuildings.map(b=>{
      const toward=Math.sign(Math.cos(b.yaw)),laneZ=laneAt(b.x);
      return [[b.x,laneZ+toward*1.2],[b.x,b.z+toward*6.4]];
    })
  });
  buildGardenBorders(town.group,{
    heightAt:groundHeight,
    lane:villageLane.map(([x,z])=>[x,z]),
    houses:villageBuildings,
    obstacles:[[-69,2.4,2.2],[-63,10.4,2.2],[-81,2.2,2.2],[-87,10.2,2.2],[-57,2.2,2.2],[-70,8,1.8],[-60,8,1.8],[-56,11.5,1.6],[-52,9,2.4]]
  });
  // A For Sale sign beside every front path. It turns to SOLD with a heart once the home is bought.
  for(const house of villageBuildings){
    const toward=Math.sign(Math.cos(house.yaw))||1;
    const canvas=document.createElement('canvas');canvas.width=256;canvas.height=160;
    const g=canvas.getContext('2d');
    const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
    const draw=owned=>{
      g.clearRect(0,0,256,160);
      g.fillStyle=owned?'#fff4d8':'#fff0f4';g.fillRect(0,0,256,160);
      g.strokeStyle=owned?'#d9a24e':'#e0668f';g.lineWidth=10;g.strokeRect(5,5,246,150);
      g.fillStyle=owned?'#b9822f':'#d1587f';g.textAlign='center';
      g.font='700 38px Georgia,serif';g.fillText(owned?'HOME':'BUILD',128,64);
      g.font='700 52px Georgia,serif';g.fillText(owned?'SWEET':'LOT',128,122);
      texture.needsUpdate=true;
    };
    homeStore.subscribe(()=>draw(homeStore.owned(house.id)));
    const sign=new T.Group();sign.name='Home sign '+house.id;
    const postMat=new T.MeshStandardMaterial({color:'#7a4f33',roughness:.85});
    const post=new T.Mesh(new T.BoxGeometry(.12,1.25,.12),postMat);post.position.y=.62;
    const board=new T.Mesh(new T.BoxGeometry(.95,.6,.07),[postMat,postMat,postMat,postMat,new T.MeshStandardMaterial({map:texture,roughness:.6}),new T.MeshStandardMaterial({map:texture,roughness:.6})]);
    board.position.y=1.25;
    sign.add(post,board);
    const x=house.x+1.9,z=house.z+toward*6.1;
    sign.position.set(x,groundHeight(x,z),z);
    sign.rotation.y=toward>0?0:Math.PI;
    town.group.add(sign);
  }
  // The Dock: a sandy pond with a pier near the entrance. Farm Island is reached from the end of the boardwalk.
  {
    const cx=44,cz=48;
    const sand=new T.Mesh(new T.CircleGeometry(1,48),new T.MeshStandardMaterial({color:'#ead9a6',roughness:1,polygonOffsetFactor:-1,polygonOffset:true}));
    sand.rotation.x=-Math.PI/2;sand.scale.set(10.5,8.2,1);sand.position.set(cx,groundHeight(cx,cz)+.03,cz);sand.name='Dock shore';
    const water=new T.Mesh(new T.CircleGeometry(1,48),new T.MeshStandardMaterial({color:'#6fc7ea',roughness:.12,metalness:0,transparent:true,opacity:.93,polygonOffset:true,polygonOffsetFactor:-2}));
    water.rotation.x=-Math.PI/2;water.scale.set(8.8,6.6,1);water.position.set(cx,groundHeight(cx,cz)+.05,cz);water.name='Dock pond';
    town.group.add(sand,water);
    const wood=new T.MeshStandardMaterial({color:'#b98757',roughness:.9}),post=new T.MeshStandardMaterial({color:'#7a4f33',roughness:.9});
    const glow=new T.MeshBasicMaterial({color:'#ffe6a3'});
    const y0=groundHeight(34,cz)+.12;
    for(let i=0;i<12;i++){
      const plank=new T.Mesh(new T.BoxGeometry(.5,.08,1.8),wood);
      plank.position.set(34+i*.55,y0,cz);plank.name='Dock plank';town.group.add(plank);
    }
    for(const [px,side] of [[34.2,-1],[34.2,1],[37.5,-1],[37.5,1],[40.8,-1],[40.8,1]]){
      const stake=new T.Mesh(new T.BoxGeometry(.13,.7,.13),post);
      stake.position.set(px,y0+.35,cz+side*.95);town.group.add(stake);
      if(px<35){const lamp=new T.Mesh(new T.SphereGeometry(.14,10,8),glow);lamp.position.set(px,y0+.82,cz+side*.95);town.group.add(lamp);}
    }
    const canvas=document.createElement('canvas');canvas.width=256;canvas.height=160;
    const g=canvas.getContext('2d');
    g.fillStyle='#e8f6ff';g.fillRect(0,0,256,160);g.strokeStyle='#4f9cc2';g.lineWidth=10;g.strokeRect(5,5,246,150);
    g.fillStyle='#2f7aa0';g.textAlign='center';g.font='700 40px Georgia,serif';g.fillText('FARM',128,66);g.font='700 44px Georgia,serif';g.fillText('ISLAND',128,122);
    const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
    const signPost=new T.Mesh(new T.BoxGeometry(.12,1.3,.12),post);signPost.position.set(32.6,groundHeight(32.6,cz-1.8)+.65,cz-1.8);
    const board=new T.Mesh(new T.BoxGeometry(1.0,.62,.07),new T.MeshStandardMaterial({map:tex,roughness:.6}));board.position.set(32.6,signPost.position.y+.62,cz-1.8);
    town.group.add(signPost,board);
  }
  // Lot corners get a wooden stake so the plot reads as land you can claim. Everything else the old cottages left inside a lot is cleared.
  const lotHalfM=6;
  const stakeMat=new T.MeshStandardMaterial({color:'#9a6a43',roughness:.9});
  for(const house of villageBuildings)for(const [sx,sz] of [[-1,-1],[1,-1],[-1,1],[1,1]]){
    const x=house.x+sx*lotHalfM,z=house.z+sz*lotHalfM;
    const stake=new T.Mesh(new T.BoxGeometry(.16,.7,.16),stakeMat);
    stake.name='Lot stake';
    stake.position.set(x,groundHeight(x,z)+.35,z);
    town.group.add(stake);
  }
  const clearLots=()=>{
    town.group.updateMatrixWorld(true);
    const rects=villageBuildings.map(b=>[b.x-lotHalfM-.4,b.x+lotHalfM+.4,b.z-lotHalfM-.4,b.z+lotHalfM+.4]);
    const box=new T.Box3(),size=new T.Vector3(),center=new T.Vector3();
    const walk=obj=>{
      for(const child of [...obj.children]){
        if(child.isLight||child.isInstancedMesh||/^(Seabed|Bridge lagoon water|Lot stake|Home sign)/.test(child.name))continue;
        box.setFromObject(child);
        if(box.isEmpty())continue;
        box.getSize(size);box.getCenter(center);
        const lx=center.x-town.group.position.x,lz=center.z-town.group.position.z;
        const inside=rects.some(([x0,x1,z0,z1])=>lx>x0&&lx<x1&&lz>z0&&lz<z1);
        const leaf=!child.children.length;
        if(inside&&(leaf?size.x<14&&size.z<14:size.x<9&&size.z<9))child.visible=false;
        else if(child.children.length)walk(child);
      }
    };
    walk(town.group);
    for(const name of ['Connected garden fences','Residential farm plots']){const g=town.group.getObjectByName(name);if(g)g.visible=false;}
  };
  clearLots();
  setTimeout(clearLots,4000);setTimeout(clearLots,12000);
  const maskCanvas=document.createElement('canvas');
  maskCanvas.width=2048;maskCanvas.height=1536;
  const mask=maskCanvas.getContext('2d');
  const minX=-128,minZ=-45,extentX=138,extentZ=95;
  mask.fillStyle='black';mask.fillRect(0,0,maskCanvas.width,maskCanvas.height);
  const mx=x=>(x-minX)*maskCanvas.width/extentX;
  const mz=z=>(z-minZ)*maskCanvas.height/extentZ;
  const metersToPx=maskCanvas.width/extentX;
  const dirtTrails=[];
  for(const {width,points} of trailRoutes){
    const curve=new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,0,z)),false,'centripetal');
    const samples=curve.getSpacedPoints(Math.ceil(curve.getLength()*5));
    dirtTrails.push(samples);
    for(let i=0;i<samples.length-1;i++){
      const a=samples[i],b=samples[i+1];
      const wear=(.78+.12*Math.sin(a.x*.32+a.z*.7)+.08*Math.sin(a.z*1.5))*width;
      for(const [spread,light] of [[2.1,28],[1.6,76],[1.2,150],[.85,240]]){
        mask.beginPath();
        mask.lineCap='round';mask.lineWidth=wear*spread*metersToPx*(1.+.065*Math.sin(a.x*3.1+a.z*2.8));
        mask.strokeStyle='rgb('+light+','+light+','+light+')';
        mask.globalCompositeOperation='lighten';
        mask.moveTo(mx(a.x),mz(a.z));mask.lineTo(mx(b.x),mz(b.z));mask.stroke();
      }
    }
  }
  mask.globalCompositeOperation='source-over';
  mask.fillStyle='black';
  mask.beginPath();
  for(let i=0;i<=190;i++){
    const z=minZ+i*extentZ/190;
    mask.lineTo(mx(center(z)-half(z)+.35),mz(z));
  }
  for(let i=190;i>=0;i--){
    const z=minZ+i*extentZ/190;
    mask.lineTo(mx(center(z)+half(z)-.35),mz(z));
  }
  mask.closePath();mask.fill();
  const trailMask=new T.CanvasTexture(maskCanvas);
  trailMask.flipY=false;
  const terrainMaterial=town.group.getObjectByName('Seabed').material;
  const applySoil=terrainMaterial.onBeforeCompile;
  terrainMaterial.onBeforeCompile=shader=>{
    applySoil(shader);
    shader.uniforms.wornTrail={value:trailMask};
    shader.fragmentShader='uniform sampler2D wornTrail;\nfloat paintHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\nfloat paintNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(paintHash(i),paintHash(i+vec2(1.,0.)),f.x),mix(paintHash(i+vec2(0.,1.)),paintHash(i+vec2(1.,1.)),f.x),f.y);}\n'+shader.fragmentShader.replace(
      'diffuseColor.rgb=mix(diffuseColor.rgb,sampleSoil,vSoilBlend*.72);',
      'diffuseColor.rgb=mix(diffuseColor.rgb,sampleSoil,vSoilBlend*.72);\n'+
      'float wear=texture2D(wornTrail,(vGroundXZ-vec2(-115.,-45.))/vec2(125.,95.)).r;\n'+
      'float grain=mix(paintNoise(vGroundXZ*3.1),paintNoise(vGroundXZ*9.7),.35);\n'+
      'vec3 earth=mix(vec3(.56,.43,.27),vec3(.69,.56,.38),grain);\n'+
      'earth=mix(earth,sampleSoil,.10);\ndiffuseColor.rgb=mix(diffuseColor.rgb,earth,wear*(.70+.30*grain));'
    );
  };
  for(const prop of town.group.children){
    if(['pine_tree','round_tree','apple_bush','bush','small_rocks'].includes(prop.name)&&
      dirtTrails.some(samples=>samples.some(p=>Math.hypot(p.x-prop.position.x,p.z-prop.position.z)<1.10))){
      prop.visible=false;
    }
  }

  // Continuous wooden panel runs leave the approach side of each plot open.
  for(const prop of town.group.children){
    if(prop.name==='picket-fence-brown.glb')prop.visible=false;
  }
  const fenceWood=mat('#9e6947'),postWood=mat('#bc8860');
  const fences=new T.Group();
  fences.name='Connected garden fences';
  town.group.add(fences);
  const fencePiece=(x,y,z,sx,sy,sz,material)=>{
    const mesh=new T.Mesh(box,material);
    mesh.position.set(x,y+plotGround(x,z),z);
    mesh.scale.set(sx,sy,sz);
    fences.add(mesh);
  };
  for(const [x,z] of claimed){
    const approachSign=z<6.6?1:-1;
    const rear=z-approachSign*2.03;
    const near=z+approachSign*1.65;
    for(const sx of [-1,1]){
      const edge=x+sx*2.19;
      for(let i=0;i<=7;i++){
        const zz=T.MathUtils.lerp(rear,near,i/7);
        fencePiece(edge,.29,zz,.085,.55,.105,i%7===0?postWood:fenceWood);
      }
      for(const y of [.20,.39])fencePiece(edge,y,(rear+near)/2,.088,.068,Math.abs(near-rear),postWood);
    }
    for(let i=1;i<9;i++){
      const xx=x-2.19+i*4.38/9;
      fencePiece(xx,.29,rear,.106,.55,.084,fenceWood);
    }
    for(const y of [.20,.39])fencePiece(x,y,rear,4.38,.068,.09,postWood);
  }

  // Batch identical plot and fence pieces to keep draw calls low.
  for(const parent of [...gardens.children,fences]){
    const batches=new Map();
    for(const mesh of [...parent.children]){
      const key=mesh.geometry.uuid+mesh.material.uuid;
      if(!batches.has(key))batches.set(key,[]);
      batches.get(key).push(mesh);
    }
    for(const meshes of batches.values()){
      if(meshes.length<2)continue;
      const {geometry,material}=meshes[0];
      const batch=new T.InstancedMesh(geometry,material,meshes.length);
      meshes.forEach((mesh,i)=>{
        mesh.updateMatrix();
        batch.setMatrixAt(i,mesh.matrix);
        mesh.removeFromParent();
      });
      batch.receiveShadow=true;
      parent.add(batch);
    }
  }
  terrainMaterial.needsUpdate=true;
  const waterTimeUpdate=time=>waterTexture.offset.y=time*.045;
  return {waterTimeUpdate};
}
