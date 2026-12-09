import {inFarmField} from './reef-farm-plan.js';
import {createLod} from './reef-lod.js';
export const natureLod=createLod();
// Allowed trees only (CommonTree, TwistedTree, Pine and the farm Apple Tree are banned). Pack trees live in props/.
// NEAR trees are the full-detail storybook ones; FAR trees are the very low poly ones and only stand in the distance.
export const NEAR_TREES=['apple-tree','forest-grove','round_canopy_tree_lod','round_canopy_tree_lod'];
export const FAR_TREES=['tp-tree','tp-tree_large','tt-tree','tt-tree_large','low-poly-grove'];
const TREE_SET=new Set([...NEAR_TREES,...FAR_TREES]);
const isTree=n=>TREE_SET.has(n);
const BANNED=/^(CommonTree|Pine|TwistedTree|Apple_Tree)/;
const sourceOf=n=>n==='round_canopy_tree_lod'||n==='blue_velvet_bloom_lod'?'./environment/meshy/':isTree(n)?'./environment/props/':'./environment/nature/';
const isGroundCover=n=>/^(Grass|Flower|Clover|Fern|Petal|Plant|Pebble)/.test(n);
// Trees, pines, bushes, flowers, rocks and mushrooms from the Stylized Nature MegaKit (CC0, Quaternius),
// scattered over the island by zone. Every piece is drawn as one InstancedMesh per sub-mesh, so a few hundred plants cost a few dozen draw calls.
import {loadReefModel} from './reef-model-loader.js';
import {relief} from './reef-relief.js';
import {worldPlan} from './reef-world-plan.js';
import {nearWater,waterEdge,blockedByWater} from './reef-world-water.js';
import {onPathOrPlaza,nearHouse} from './reef-paths.js';
import {seabedSamples} from './reef-seabed-layout.js';
import {FORESTS,TRAILS,TREE_SPOTS,buildForestDetail,trailNear,inClearing} from './reef-forests.js';
import {BOARDWALK_ROUTES,BOARDWALK_HALF,boardwalkSamples} from './reef-boardwalk.js';

const rngFrom=seed=>{let s=seed>>>0;return()=>((s=(1664525*s+1013904223)>>>0)/4294967296);};
// Everything here is sized against the player, who stands about 1.3 tall: trees ~3 to 5, bushes under one, rocks knee high.
const PIECES={
  'apple-tree':3.0,'round_canopy_tree_lod':3.5,'blue_velvet_bloom_lod':.7,'forest-grove':3.9,'tp-tree':4.4,'tp-tree_large':5.0,'tt-tree':4.4,'tt-tree_large':5.2,'low-poly-grove':4.2,
  Bush_Common:1.0,Bush_Common_Flowers:1.05,Fern_1:.9,Plant_1:.8,Plant_7:.8,
  Flower_3_Group:.55,Flower_4_Group:.55,Flower_3_Single:.5,Flower_4_Single:.5,Clover_1:.35,
  Grass_Common_Tall:.8,Grass_Common_Short:.5,Grass_Wispy_Tall:.9,
  Mushroom_Common:.45,Mushroom_Laetiporus:.5,Rock_Medium_1:1.3,Rock_Medium_2:1.1,Rock_Medium_3:1.5,Pebble_Round_1:.35,Pebble_Round_2:.3
};
for(const k of Object.keys(PIECES))PIECES[k]*=TREE_SET.has(k)?1:/Bush/.test(k)?.75:/Rock/.test(k)?.62:/Pebble/.test(k)?.8:.78;
const dist=(x,z,a,b)=>Math.hypot(x-a,z-b);
const ringBand=(x,z)=>{const r=Math.hypot(x,z);return r>47&&r<92;};      // hub, loop road and home lots stay clear
const entrance=(x,z)=>false;
const oldVillage=()=>false;
const roadPts=[];for(const p of seabedSamples)for(let i=0;i<p.samples.length;i+=4)roadPts.push([p.samples[i].x,p.samples[i].z]);
const spokes=[[[0,50],[0,126]],[[0,-12],[0,-90]],[[-33,6],[-66,0],[-86,2],[-100,10],[-108,30],[-112,52]],[[38,7],[66,0],[90,2],[110,4]]];
const nearSpoke=(x,z)=>spokes.some(s=>s.some((a,i)=>{const b=s[i+1];if(!b)return false;const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)));return Math.hypot(x-(a[0]+dx*t),z-(a[1]+dz*t))<4.5;}));
const inPlaza=(x,z)=>Math.hypot(x-worldPlan.events.plaza.x,z-worldPlan.events.plaza.z)<worldPlan.events.plaza.r+5;
const skip=(x,z,pad=0)=>trailNear(x,z,1+pad)||inClearing(x,z,.4)||onPathOrPlaza(x,z,1+pad)||inFarmField(x,z,pad)||inPlaza(x,z)||ringBand(x,z)||nearSpoke(x,z)||entrance(x,z)||nearWater(x,z,2+pad)||oldVillage(x,z)||Math.hypot(x,z)>148;

export async function buildWorldNature(T,group,groundHeight){
  const holder=new T.Group();holder.name='World nature';group.add(holder);
  const placements=new Map();
  const put=(name,x,z,scale=1,yaw=null,sink=0)=>{
    if(!name||BANNED.test(name)||/^(Grass|Fern|Plant|Clover)/.test(name))return; // banned trees never placed; grass is its own system now
    if(!placements.has(name))placements.set(name,[]);
    placements.get(name).push([x,z,scale,yaw,sink]);
  };
  const rng=rngFrom(4242);
  const pick=(a)=>a[Math.floor(rng()*a.length)];
  const trees=NEAR_TREES,far=FAR_TREES;
  const spread=(count,cx,cz,rx,rz,make,gap=0)=>{
    const placed=[];
    for(let i=0,tries=0;i<count&&tries<count*14;tries++){
      const a=rng()*Math.PI*2,d=Math.sqrt(rng()),x=cx+Math.cos(a)*d*rx,z=cz+Math.sin(a)*d*rz;
      if(skip(x,z))continue;
      if(gap&&placed.some(p=>Math.hypot(p[0]-x,p[1]-z)<gap))continue;
      placed.push([x,z]);make(x,z,d);i++;
    }
  };
  // Layered planting, the Heartopia way: near trees in a few forest pockets with ferns and mushrooms underneath,
  // a handful of landmark trees in pairs, and the very low poly trees only in a far band so they read as distance.
  // Forest parks: each one is dense woodland with a clearing in the middle (kept open by skip), thinning out at the edge,
  // with shrubs and one colour of wildflowers where the wood meets the meadow. The trail and the clearing stay free.
  const park=(f)=>{
    const [cx,cz]=f.center,R=f.radius;
    if(f.open){
      // open meadow parks: no wood, a few lone trees on the edge, and the ground covered in what grows here
      for(let i=0,tries=0;i<3&&tries<60;tries++){const a=rng()*6.28,d=R*(1.0+rng()*.25),x=cx+Math.cos(a)*d,z=cz+Math.sin(a)*d;if(skip(x,z))continue;put(pick(trees),x,z,.85+rng()*.3);i++;}
      const flora=f.id==='lavender-fields'?['blue_velvet_bloom_lod','Flower_4_Group','Flower_4_Single']:f.id==='cranberry-bog'?['Rock_Medium_1','Pebble_Round_1','Clover_1']:['Flower_3_Group','Clover_1','Flower_3_Single'];
      for(let i=0,tries=0;i<R*13&&tries<R*150;tries++){const a=rng()*6.28,d=Math.sqrt(rng())*R*1.05,x=cx+Math.cos(a)*d,z=cz+Math.sin(a)*d;if(skip(x,z))continue;put(pick(flora),x,z,.8+rng()*.5);i++;}
      for(let k=0;k<4;k++){const a=rng()*6.28,x=cx+Math.cos(a)*R*.9,z=cz+Math.sin(a)*R*.9;if(!skip(x,z))put(pick(['Rock_Medium_1','Rock_Medium_2']),x,z,.7+rng()*.5,null,.15);}
      return;
    }
    const mix=[f.trees,f.trees,f.trees,'apple-tree'];
    const placed=[];const area=Math.PI*R*R;
    const tryTree=(x,z,k)=>{if(skip(x,z)||placed.some(p=>Math.hypot(p[0]-x,p[1]-z)<2.9))return false;placed.push([x,z]);put(pick(mix),x,z,k);TREE_SPOTS.push([x,z,k,f.id]);return true;};
    // canopy: dense, thinning only at the very edge, in mixed sizes so the tops are never one height
    for(let i=0,tries=0;i<area/18&&tries<area*4;tries++){
      const a=rng()*Math.PI*2,d=Math.sqrt(rng()),x=cx+Math.cos(a)*d*R,z=cz+Math.sin(a)*d*R;
      if(d>.88&&rng()<(d-.88)*5)continue;
      if(tryTree(x,z,.72+rng()*.6))i++;
    }
    // trees lining both sides of the trail, so walking in feels like going through a green tunnel
    const trail=TRAILS.find(t=>t.forest===f);
    if(trail)trail.pts.forEach((pt,i)=>{if(i%3)return;const nx=-(trail.pts[Math.min(i+1,trail.pts.length-1)].z-pt.z),nz=trail.pts[Math.min(i+1,trail.pts.length-1)].x-pt.x,l=Math.hypot(nx,nz)||1;
      if(Math.hypot(pt.x-cx,pt.z-cz)>R+10)return;
      for(const side of [-1,1])tryTree(pt.x+nx/l*side*(3.4+rng()*1.8),pt.z+nz/l*side*(3.4+rng()*1.8),.8+rng()*.5);});
    // saplings and young trees in the gaps
    for(let i=0,tries=0;i<area/22&&tries<area*3;tries++){
      const a=rng()*Math.PI*2,d=Math.sqrt(rng()),x=cx+Math.cos(a)*d*R,z=cz+Math.sin(a)*d*R;
      if(skip(x,z)||placed.some(p=>Math.hypot(p[0]-x,p[1]-z)<1.8))continue;placed.push([x,z]);const sk=.4+rng()*.25;put(pick(mix),x,z,sk);TREE_SPOTS.push([x,z,sk,f.id]);i++;
    }
    // shrubs in little groups under the trees
    for(let g=0;g<Math.round(R*3.2);g++){
      const a=rng()*Math.PI*2,d=Math.sqrt(rng())*R,gx=cx+Math.cos(a)*d,gz=cz+Math.sin(a)*d,n=2+Math.floor(rng()*3);
      for(let k=0;k<n;k++){const x=gx+(rng()-.5)*2.6,z=gz+(rng()-.5)*2.6;if(!skip(x,z))put(rng()<.6?'Bush_Common':'Bush_Common_Flowers',x,z,.75+rng()*.4);}
    }
    // meadow edge: a drift of one colour of flowers and a few rocks in a cluster
    const drift=rng()<.5?'Flower_3_Group':'Flower_4_Group';
    for(let i=0,tries=0;i<26&&tries<300;tries++){const a=rng()*Math.PI*2,d=R*(.92+rng()*.3),x=cx+Math.cos(a)*d,z=cz+Math.sin(a)*d;if(skip(x,z))continue;put(drift,x,z,.9+rng()*.5);i++;}
    const ra=rng()*6.28;for(let k=0;k<4;k++){const x=cx+Math.cos(ra)*(R*.8)+(rng()-.5)*3,z=cz+Math.sin(ra)*(R*.8)+(rng()-.5)*3;if(!skip(x,z))put(pick(['Rock_Medium_1','Rock_Medium_2','Rock_Medium_3']),x,z,.7+rng()*.6,null,.15);}
    // the clearing: a ring of what grows here, as decoration (the real forage nodes come from reef-gather)
    if(f.kind==='mushroom')for(let k=0;k<14;k++){const a=rng()*6.28,d=5.5+rng()*5,x=cx+Math.cos(a)*d,z=cz+Math.sin(a)*d;if(!skip(x,z,-.4))put(rng()<.5?'Mushroom_Common':'Mushroom_Laetiporus',x,z,.8+rng()*.6);}
  };
  FORESTS.forEach(park);
  // Roadside woods: both sides of the south road and the east road, so the walk to the pier and the station is through trees.
  const woods=[[16,112,12,16],[92,16,18,9],[92,-14,18,9],[-30,-62,14,10],[30,-62,14,10]];
  for(const [cx,cz,rx,rz] of woods)spread(Math.round(rx*rz/9),cx,cz,rx,rz,(x,z,d)=>{if(rng()<d*.5)return;put(pick(trees),x,z,.85+rng()*.4);},3.4);
  // Far band: only the very low poly trees, beyond the island's playable edge.
  for(let i=0,tries=0;i<90&&tries<3000;tries++){
    const a=rng()*Math.PI*2,r=136+rng()*26,x=Math.cos(a)*r,z=Math.sin(a)*r;
    if(nearWater(x,z,2)||z>126)continue;
    put(pick(far),x,z,.9+rng()*.6,null,.2);i++;
  }
  // Landmark trees in pairs, kept off the hub, the loop road and the water.
  spread(16,0,10,150,140,(x,z)=>{const n=3+Math.floor(rng()*3);for(let k=0;k<n;k++)put(pick(trees),x+(rng()-.5)*7,z+(rng()-.5)*7,.85+rng()*.4);},16);
  // Edge planting along every boardwalk: bushes with flower drifts on both sides, in clusters of one colour.
  for(const route of BOARDWALK_ROUTES){
    const drift=['Flower_3_Group','Flower_4_Group'];let tone=0;
    boardwalkSamples(T,route,1).forEach((sm,i)=>{
      if(i%4!==0)return;
      if(i%28===0)tone=Math.floor(rng()*2);
      for(const side of [-1,1]){
        const off=BOARDWALK_HALF+1.0+rng()*.9,x=sm.x-sm.tz*side*off,z=sm.z+sm.tx*side*off;
        if(blockedByWater(x,z))continue;
        const r=rng();
        if(r<.4)put(rng()<.5?'Bush_Common':'Bush_Common_Flowers',x,z,.9+rng()*.5);
        else put(drift[tone],x,z,.9+rng()*.5);
      }
    });
  }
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
  spread(40,0,10,150,140,(x,z)=>put(pick(['Bush_Common','Bush_Common_Flowers']),x,z,.75+rng()*.4),6);

  buildForestDetail(holder,groundHeight);
  const m4=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),p=new T.Vector3(),s=new T.Vector3(),up=new T.Vector3(0,1,0);
  await Promise.all([...placements.keys()].map(async name=>{
    try{
      const {scene}=await loadReefModel(sourceOf(name)+name+'.glb');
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
        if(isTree(name))natureLod.addTree({name,meshes:made,mats,box,parent:holder,range:22});
        else if(isGroundCover(name))natureLod.addCull({meshes:made,mats,parent:holder,range:name.startsWith('Pebble')?60:80});
      }
    }catch(err){/* a missing piece just leaves that plant out */}
  }));
  return holder;
}

// The older hand-built pines and round trees are swapped for the kit trees so the whole island shares one tree style.
export async function replaceOldTrees(T,group,groundHeight){
  const old=[];
  group.traverse(o=>{if(o.name==='pine_tree'||o.name==='round_tree'||o.name==='Swapped trees')old.push(o);});
  for(const o of old)o.removeFromParent();
}
