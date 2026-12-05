import {inFarmField} from './reef-farm-plan.js';
import {createLod} from './reef-lod.js';
export const natureLod=createLod();
const isTree=n=>/^(CommonTree|Pine|TwistedTree)/.test(n);
const isGroundCover=n=>/^(Grass|Flower|Clover|Fern|Petal|Plant|Pebble)/.test(n);
// Trees, pines, bushes, flowers, rocks and mushrooms from the Stylized Nature MegaKit (CC0, Quaternius),
// scattered over the island by zone. Every piece is drawn as one InstancedMesh per sub-mesh, so a few hundred plants cost a few dozen draw calls.
import {loadReefModel} from './reef-model-loader.js';
import {relief} from './reef-relief.js';
import {worldPlan} from './reef-world-plan.js';
import {nearWater,waterEdge,blockedByWater} from './reef-world-water.js';
import {onPathOrPlaza,nearHouse} from './reef-paths.js';
import {seabedSamples} from './reef-seabed-layout.js';

const rngFrom=seed=>{let s=seed>>>0;return()=>((s=(1664525*s+1013904223)>>>0)/4294967296);};
// Everything here is sized against the player, who stands about 1.3 tall: trees ~3 to 5, bushes under one, rocks knee high.
const PIECES={
  CommonTree_1:5.6,CommonTree_2:5.2,CommonTree_3:5,TwistedTree_1:5,Pine_1:8,Pine_2:7.2,Pine_3:8.6,
  Bush_Common:1.3,Bush_Common_Flowers:1.4,Fern_1:.9,Plant_1:.8,Plant_7:.8,
  Flower_3_Group:.55,Flower_4_Group:.55,Flower_3_Single:.5,Flower_4_Single:.5,Clover_1:.35,
  Grass_Common_Tall:.8,Grass_Common_Short:.5,Grass_Wispy_Tall:.9,
  Mushroom_Common:.45,Mushroom_Laetiporus:.5,Rock_Medium_1:1.3,Rock_Medium_2:1.1,Rock_Medium_3:1.5,Pebble_Round_1:.35,Pebble_Round_2:.3
};
for(const k of Object.keys(PIECES))PIECES[k]*=/Pine/.test(k)?.6:/Tree/.test(k)?.62:/Bush/.test(k)?.75:/Rock/.test(k)?.62:/Pebble/.test(k)?.8:.78;
const dist=(x,z,a,b)=>Math.hypot(x-a,z-b);
const ringBand=(x,z)=>{const r=Math.hypot(x,z);return r>47&&r<92;};      // hub, loop road and home lots stay clear
const entrance=(x,z)=>false;
const oldVillage=()=>false;
const roadPts=[];for(const p of seabedSamples)for(let i=0;i<p.samples.length;i+=4)roadPts.push([p.samples[i].x,p.samples[i].z]);
const spokes=[[[0,50],[0,126]],[[0,-12],[0,-90]],[[-33,6],[-66,0],[-86,2],[-100,10],[-108,30],[-112,52]],[[38,7],[66,0],[90,2],[110,4]]];
const nearSpoke=(x,z)=>spokes.some(s=>s.some((a,i)=>{const b=s[i+1];if(!b)return false;const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)));return Math.hypot(x-(a[0]+dx*t),z-(a[1]+dz*t))<4.5;}));
const inPlaza=(x,z)=>Math.hypot(x-worldPlan.events.plaza.x,z-worldPlan.events.plaza.z)<worldPlan.events.plaza.r+5;
const skip=(x,z,pad=0)=>onPathOrPlaza(x,z,1+pad)||inFarmField(x,z,pad)||inPlaza(x,z)||ringBand(x,z)||nearSpoke(x,z)||entrance(x,z)||nearWater(x,z,2+pad)||oldVillage(x,z)||Math.hypot(x,z)>148;

export async function buildWorldNature(T,group,groundHeight){
  const holder=new T.Group();holder.name='World nature';group.add(holder);
  const placements=new Map();
  const put=(name,x,z,scale=1,yaw=null,sink=0)=>{
    if(!placements.has(name))placements.set(name,[]);
    placements.get(name).push([x,z,scale,yaw,sink]);
  };
  const rng=rngFrom(4242);
  const pick=(a)=>a[Math.floor(rng()*a.length)];
  const trees=['CommonTree_1','CommonTree_2','CommonTree_3','TwistedTree_1'],pines=['Pine_1','Pine_2','Pine_3'];
  const spread=(count,cx,cz,rx,rz,make,gap=0)=>{
    const placed=[];
    for(let i=0,tries=0;i<count&&tries<count*14;tries++){
      const a=rng()*Math.PI*2,d=Math.sqrt(rng()),x=cx+Math.cos(a)*d*rx,z=cz+Math.sin(a)*d*rz;
      if(skip(x,z))continue;
      if(gap&&placed.some(p=>Math.hypot(p[0]-x,p[1]-z)<gap))continue;
      placed.push([x,z]);make(x,z,d);i++;
    }
  };
  // Forests: east (beside the forest lake), north west, and a south east grove. Mixed canopy with ferns and mushrooms underneath.
  const forest=(cx,cz,rx,rz,count)=>{
    spread(count,cx,cz,rx,rz,(x,z,d)=>{
      const pine=rng()<.38+d*.2;
      put(pine?pick(pines):pick(trees),x,z,.8+rng()*.5);
    },4.2);
    spread(Math.floor(count*1.1),cx,cz,rx,rz,(x,z)=>{
      const r=rng();
      put(r<.4?'Fern_1':r<.7?'Plant_1':r<.85?'Mushroom_Common':'Mushroom_Laetiporus',x,z,.8+rng()*.7);
    });
  };
  forest(104,-62,26,34,52);
  forest(-108,-72,26,24,40);
  forest(100,92,20,22,26);
  forest(-30,-118,34,12,26);
  // Pines up the foothills and mountain slopes.
  for(let i=0,tries=0;i<150&&tries<4000;tries++){
    const x=(rng()*2-1)*165,z=-165+rng()*250;
    const h=relief(x,z);
    if(h<.8||h>7.5||nearWater(x,z,2)||z>70)continue;
    put(rng()<.8?pick(pines):pick(trees),x,z,.9+rng()*.6,null,.2);i++;
  }
  // Single meadow trees, kept off the hub, the loop road and the water.
  spread(40,0,10,150,140,(x,z)=>put(pick(trees),x,z,.9+rng()*.45),12);
  // Events area: the flower field and a few bushes around it.
  const f=worldPlan.events.flowerField;
  spread(220,f.x,f.z,f.rx,f.rz,(x,z)=>{
    const r=rng();
    put(r<.32?'Flower_3_Group':r<.64?'Flower_4_Group':r<.82?'Flower_3_Single':'Flower_4_Single',x,z,.8+rng()*.7);
  });
  spread(60,f.x,f.z,f.rx+4,f.rz+4,(x,z)=>put('Clover_1',x,z,1+rng()),0);
  spread(9,f.x,f.z,f.rx+6,f.rz+6,(x,z)=>put(rng()<.5?'Bush_Common_Flowers':'Bush_Common',x,z,.9+rng()*.5));
  // Lake and river banks: rocks, pebbles, tall grass.
  for(let i=0,tries=0;i<420&&tries<12000;tries++){
    const x=(rng()*2-1)*140,z=(rng()*2-1)*140;
    if(inFarmField(x,z)||inPlaza(x,z)||ringBand(x,z)||entrance(x,z)||oldVillage(x,z)||blockedByWater(x,z))continue;
    const e=waterEdge(x,z);
    if(e<.12||e>.75||z>124)continue;
    const r=rng();
    if(r<.22)put(pick(['Rock_Medium_1','Rock_Medium_2','Rock_Medium_3']),x,z,.7+rng()*.8,null,.15);
    else if(r<.5)put(pick(['Pebble_Round_1','Pebble_Round_2']),x,z,.8+rng()*1.2);
    else put(pick(['Grass_Wispy_Tall','Grass_Common_Tall']),x,z,.9+rng()*.9);
    i++;
  }
  // Meadow grass and wild flowers across open ground.
  spread(1700,0,10,150,140,(x,z)=>put(pick(['Grass_Common_Short','Grass_Common_Short','Grass_Common_Tall','Grass_Wispy_Tall']),x,z,.8+rng()*.8));
  spread(90,0,10,150,140,(x,z)=>put(pick(['Flower_3_Single','Flower_4_Single','Clover_1']),x,z,.9+rng()*.6));
  spread(26,0,10,150,140,(x,z)=>put(pick(['Bush_Common','Bush_Common_Flowers']),x,z,.8+rng()*.6),6);

  const m4=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),p=new T.Vector3(),s=new T.Vector3(),up=new T.Vector3(0,1,0);
  await Promise.all([...placements.keys()].map(async name=>{
    try{
      const {scene}=await loadReefModel('./environment/nature/'+name+'.glb');
      scene.updateMatrixWorld(true);
      const box=new T.Box3().setFromObject(scene),height=Math.max(.001,box.max.y-box.min.y),base=PIECES[name]/height;
      const list=placements.get(name),made=[];
      scene.traverse(mesh=>{
        if(!mesh.isMesh)return;
        const geo=mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
        geo.translate(-(box.min.x+box.max.x)/2,-box.min.y,-(box.min.z+box.max.z)/2);
        const mat=mesh.material;mat.side=T.DoubleSide;
        const inst=new T.InstancedMesh(geo,mat,list.length);
        inst.name=name;
        list.forEach(([x,z,k,yaw,sink],i)=>{
          e.set(0,yaw??rng()*Math.PI*2,0);q.setFromEuler(e);
          p.set(x,groundHeight(x,z)-sink,z);s.setScalar(base*k);
          m4.compose(p,q,s);inst.setMatrixAt(i,m4);
        });
        inst.instanceMatrix.needsUpdate=true;
        inst.frustumCulled=false;
        holder.add(inst);made.push(inst);
      });
      if(made.length){
        const mats=made[0].instanceMatrix.array.slice();
        if(isTree(name))natureLod.addTree({name,meshes:made,mats,box,parent:holder});
        else if(isGroundCover(name))natureLod.addCull({meshes:made,mats,parent:holder,range:name.startsWith('Pebble')?60:80});
      }
    }catch(err){/* a missing piece just leaves that plant out */}
  }));
  return holder;
}

// The older hand-built pines and round trees are swapped for the kit trees so the whole island shares one tree style.
export async function replaceOldTrees(T,group,groundHeight){
  const old=[];
  group.traverse(o=>{if((o.name==='pine_tree'||o.name==='round_tree')&&o.visible&&!o.userData.swapped)old.push(o);});
  if(!old.length)return;
  const rng=rngFrom(77+old.length);
  const want=new Map();
  for(const o of old){
    o.userData.swapped=true;
    const p=new T.Vector3();o.getWorldPosition(p);
    if(nearWater(p.x-group.position.x,p.z-group.position.z,1.2)||nearHouse(p.x-group.position.x,p.z-group.position.z,.6)){o.visible=false;continue;}
    const pine=o.name==='pine_tree';
    const name=pine?['Pine_1','Pine_2','Pine_3'][Math.floor(rng()*3)]:['CommonTree_1','CommonTree_2','CommonTree_3'][Math.floor(rng()*3)];
    if(!want.has(name))want.set(name,[]);
    want.get(name).push([p.x-group.position.x,p.z-group.position.z,(.85+rng()*.3)*.8]);
    o.visible=false;
  }
  const m4=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),pp=new T.Vector3(),sc=new T.Vector3();
  const holder=new T.Group();holder.name='Swapped trees';group.add(holder);
  for(const [name,list] of want){
    const {scene}=await loadReefModel('./environment/nature/'+name+'.glb');
    scene.updateMatrixWorld(true);
    const box=new T.Box3().setFromObject(scene),h=Math.max(.001,box.max.y-box.min.y),base=PIECES[name]/h;
    const made=[];
    scene.traverse(mesh=>{
      if(!mesh.isMesh)return;
      const geo=mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
      geo.translate(-(box.min.x+box.max.x)/2,-box.min.y,-(box.min.z+box.max.z)/2);
      mesh.material.side=T.DoubleSide;
      const inst=new T.InstancedMesh(geo,mesh.material,list.length);
      list.forEach(([x,z,k],i)=>{e.set(0,rng()*Math.PI*2,0);q.setFromEuler(e);pp.set(x,groundHeight(x,z),z);sc.setScalar(base*k);m4.compose(pp,q,sc);inst.setMatrixAt(i,m4);});
      inst.frustumCulled=false;holder.add(inst);made.push(inst);
    });
    if(made.length)natureLod.addTree({name,meshes:made,mats:made[0].instanceMatrix.array.slice(),box,parent:holder});
  }
}
