// Sunpetal shop scale is stylized, not 1:1: approved Joy avatar is 1.31 world metres.
export const PLAYER_HEIGHT=1.31,FLOOR_Y=.14;
const SMALL={
 'tg-bread':[.28,.14,.19],'tg-bread_roll':[.15,.10,.14],'tg-cookie':[.115,.042,.115],
 'interior-mug':[.12,.13,.11],'interior-plate_a':[.23,.045,.23],'interior-kettle':[.22,.21,.20],
 'interior-grapes_bowl':[.24,.13,.24],'interior-cheese_a':[.16,.12,.16],'interior-apple':[.10,.11,.10],'interior-jam':[.11,.15,.11],
 'interior-picnic_basket_round':[.37,.30,.33],'interior-picnic_blanket_red_folded':[.28,.09,.26],'interior-picnic_blanket_blue_folded':[.28,.09,.26],'interior-picnic_blanket_green_folded':[.28,.09,.26],
 'interior-pothos_plant_small_potted':[.23,.36,.23],'interior-cacti_plant_pot_small':[.18,.27,.18],
 'interior-pot_a_medium':[.23,.24,.23],'interior-pot_b_small':[.19,.20,.19],'interior-pot_c_medium':[.23,.24,.23],
 'interior-monstera_plant_medium_potted':[.53,.85,.53],'interior-pothos_plant_medium_potted':[.48,.75,.48],
 'interior-books_a':[.25,.15,.20],'interior-books_b':[.25,.15,.20],'interior-kitchen_roll':[.11,.18,.11],'interior-knife_block':[.15,.19,.14],
 'interior-pan':[.26,.10,.18],'interior-pot':[.23,.18,.22],'interior-lamp_a':[.28,.36,.28],
 'interior-clock':[.32,.32,.055],'Flower_3_Group':[.28,.34,.28],'Flower_4_Group':[.28,.34,.28],
 'Prop_Crate_1':[.54,.46,.54],'Prop_Barrel_1':[.49,.63,.49],'interior-broom':[.24,1.05,.24]
};
export function calibrated(key,w,h,d){let dims=[w,h,d];
 if(SMALL[key])dims=dims.map((v,i)=>Math.min(v,SMALL[key][i]));
 const f={
 'gc-cafe-counter':[.85,.78,.84], 'kk-table_medium':[.86,.62,.83],
 'gc-bistro-table':[.81,.61,.81], 'gc-cafe-chair-bentwood':[.47,.71,.49],
 'kk-armchair':[.81,.79,.83], 'interior-desk':[.83,.64,.81],
 'interior-rounded_table_b':[.49,.46,.49], 'kr-kitchencounter_straight_decorated':[.85,1.04,.80], 'kr-kitchencounter_sink':[.85,.74,.80],
 'kr-stove_single':[.75,.76,.76], 'interior-mirror_a':[.61,1.19,.095],
 'Sunpetal_Glass_Pastry_Display':[1.82,1.16,.75]
 }[key];
 if(f){if(['gc-cafe-counter','kk-table_medium','gc-bistro-table','interior-desk','kr-kitchencounter_straight_decorated','kr-kitchencounter_sink'].includes(key))dims=[w*f[0],Math.min(h,f[1]),d*f[2]];else dims=dims.map((v,i)=>Math.min(v,f[i]));}
 return dims;
}
export function makeContactResolver(T,parent) {
 const ray=new T.Raycaster(),up=new T.Vector3(0,1,0),normal=new T.Vector3(),nm=new T.Matrix3();
 function hits(t,x,z,filter){
  parent.updateWorldMatrix(true,true);
  ray.set(parent.localToWorld(new T.Vector3(x,4.1,z)),new T.Vector3(0,-1,0));
  return ray.intersectObject(t.obj,true).filter(hit=>{
   if(filter&&!filter(hit.object))return false;
   if(!hit.face)return false;normal.copy(hit.face.normal).applyMatrix3(nm.getNormalMatrix(hit.object.matrixWorld)).normalize();
   return normal.dot(up)>.60;
  }).map(hit=>parent.worldToLocal(hit.point.clone()).y);
 }
 function topAt(t,x,z,filter){const yy=hits(t,x,z,filter);return yy.length?yy[0]:null;}
 function locate(t,x,z,w,d,filter=null,allowOverlap=false){
  const xlim=Math.max(0,t.extX-w*.5-.018),zlim=Math.max(0,t.extZ-d*.5-.018);
  const cx=T.MathUtils.clamp(x,t.x-xlim,t.x+xlim),cz=T.MathUtils.clamp(z,t.z-zlim,t.z+zlim);
  const sample=[];for(const dx of [0,-.10,.10,-.21,.21,-.33,.33])for(const dz of [0,-.10,.10,-.21,.21,-.33,.33])sample.push([T.MathUtils.clamp(cx+dx,t.x-xlim,t.x+xlim),T.MathUtils.clamp(cz+dz,t.z-zlim,t.z+zlim)]);
  sample.sort((a,b)=>Math.hypot(a[0]-x,a[1]-z)-Math.hypot(b[0]-x,b[1]-z));
  for(const [xx,zz] of sample){
   if(!allowOverlap&&t.occupied.some(q=>Math.abs(xx-q.x)<(w+q.w)*.5+.018&&Math.abs(zz-q.z)<(d+q.d)*.5+.018))continue;
   const y=topAt(t,xx,zz,filter);if(y===null||y<FLOOR_Y+.15)continue;
   const edge=[[-.36,0],[.36,0],[0,-.36],[0,.36]].map(([dx,dz])=>topAt(t,xx+w*dx,zz+d*dz,filter));
   // Table edge, steep food garnish, or tall decoration is not a valid support plane.
   if(edge.filter(v=>v!==null&&Math.abs(v-y)<.035).length<3)continue;
   if(!allowOverlap)t.occupied.push({x:xx,z:zz,w,d});return {x:xx,z:zz,y:y-.002};
  }
  // If a tiny prop is deliberately on a plate, only its center needs support.
  if(allowOverlap){const y=topAt(t,cx,cz,filter);if(y!==null)return {x:cx,z:cz,y:y-.002};}
  return null;
 }
 return {locate,topAt};
}
