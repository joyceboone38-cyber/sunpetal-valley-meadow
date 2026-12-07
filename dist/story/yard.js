// The homestead yard: a crafting station and some overgrown debris to clear (Quests 002 and 004).
// Cleared debris is remembered in the story save, so it stays cleared after a reload.
import * as T from '../vendor/three.module.min.js';
import {story,flag,setFlag,saveStory} from './state.js';
import {DEBRIS,STARTER_RECIPE} from './quest-data.js';

const SPOTS=[ // offsets from the lot centre in metres: type, dx, dz
  ['branch',-4.6,-3.2],['rock',-5.4,1.2],['weed',-3.8,4.6],['branch',4.4,-4.4],['rock',5.2,.6],['weed',3.6,4.9],['branch',0,-6.2],['rock',-1.4,6.3],['branch',6.2,-2.2],['weed',-6.2,-1.8]
];
const mat=c=>new T.MeshStandardMaterial({color:c,roughness:.85,flatShading:true});
function make(type){
  const g=new T.Group();
  if(type==='rock'){const m=new T.Mesh(new T.DodecahedronGeometry(.42,0),mat('#9aa0a8'));m.scale.set(1,.65,.85);m.position.y=.2;g.add(m);}
  if(type==='branch'){for(const [r,x] of [[.5,-.1],[-.4,.12]]){const m=new T.Mesh(new T.CylinderGeometry(.045,.06,.95,6),mat('#8a5a38'));m.rotation.z=Math.PI/2;m.rotation.y=r;m.position.set(x,.07,0);g.add(m);}}
  if(type==='weed'){for(let i=0;i<5;i++){const m=new T.Mesh(new T.ConeGeometry(.07,.55,5),mat(i%2?'#6aa84f':'#4f8f3f'));m.position.set((i-2)*.09,.27,(i%3-1)*.07);m.rotation.z=(i-2)*.12;g.add(m);}}
  return g;
}
function bench(){ // a plain worktable with a mallet, in the pastel kit colours
  const g=new T.Group(),wood=mat('#c9955f'),dark=mat('#8a5a38');
  const top=new T.Mesh(new T.BoxGeometry(1.5,.12,.8),wood);top.position.y=.82;g.add(top);
  for(const [x,z] of [[-.62,-.3],[.62,-.3],[-.62,.3],[.62,.3]]){const l=new T.Mesh(new T.BoxGeometry(.1,.8,.1),dark);l.position.set(x,.4,z);g.add(l);}
  const shelf=new T.Mesh(new T.BoxGeometry(1.4,.07,.6),dark);shelf.position.y=.3;g.add(shelf);
  const head=new T.Mesh(new T.BoxGeometry(.28,.14,.14),mat('#e0668f'));head.position.set(.3,.95,0);g.add(head);
  const handle=new T.Mesh(new T.CylinderGeometry(.03,.03,.34,6),dark);handle.rotation.z=Math.PI/2;handle.position.set(.12,.95,0);g.add(handle);
  return g;
}
export function buildYard(parent,lot,frame,items){
  const root=new T.Group();root.name='Homestead yard';parent.add(root);
  const cx=frame.x+lot.x,cz=frame.z+lot.z,cleared=new Set(flag('clearedDebris')||[]),nodes=[];
  SPOTS.forEach(([type,dx,dz],i)=>{
    const id='debris-'+i;if(cleared.has(id))return;
    const g=make(type);g.position.set(cx+dx,.12,cz+dz);g.rotation.y=i*1.7;root.add(g);nodes.push({id,type,g,x:cx+dx,z:cz+dz});
  });
  const st=bench();st.position.set(cx+3.2,.12,cz+2.2);st.rotation.y=-.5;root.add(st);
  const station={x:cx+3.2,z:cz+2.2};
  return {
    root,station,
    nearestDebris(x,z,range=1.9){let best=null,bd=range;for(const n of nodes){if(n.cleared)continue;const d=Math.hypot(x-n.x,z-n.z);if(d<bd){bd=d;best=n;}}return best;},
    nearStation:(x,z,range=2.3)=>Math.hypot(x-station.x,z-station.z)<range,
    clear(n){
      if(n.cleared)return null;n.cleared=true;n.g.visible=false;
      const list=[...new Set([...(flag('clearedDebris')||[]),n.id])];setFlag('clearedDebris',list);
      const gives=DEBRIS[n.type].gives;items[gives]=(items[gives]||0)+1;return {type:n.type,gives,label:DEBRIS[n.type].label};
    },
    canCraft:()=>Object.entries(STARTER_RECIPE.needs).every(([k,v])=>(items[k]||0)>=v),
    craft(){
      if(!Object.entries(STARTER_RECIPE.needs).every(([k,v])=>(items[k]||0)>=v))return false;
      for(const [k,v] of Object.entries(STARTER_RECIPE.needs))items[k]-=v;
      items[STARTER_RECIPE.makes]=(items[STARTER_RECIPE.makes]||0)+1;saveStory();return true;
    }
  };
}
